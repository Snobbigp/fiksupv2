import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

// Dynamic CORS based on allowed origins
const getAllowedOrigins = () => [
  'https://fiksup.com',
  'https://www.fiksup.com',
  'https://fiksup.lovable.app',
  'https://zdpazrgacvpwxdxikchh.lovable.app',
  'http://localhost:5173',
  'http://localhost:3000',
];

const isAllowedOrigin = (origin: string | null): boolean => {
  if (!origin) return false;
  const allowedOrigins = getAllowedOrigins();
  if (allowedOrigins.includes(origin)) return true;
  if (origin.endsWith('.lovable.app')) return true;
  return false;
};

const getCorsHeaders = (requestOrigin: string | null) => {
  const origin = isAllowedOrigin(requestOrigin) 
    ? requestOrigin 
    : getAllowedOrigins()[0];
  return {
    'Access-Control-Allow-Origin': origin!,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
    'Access-Control-Allow-Credentials': 'true',
  };
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[CREATE-ACH-PAYMENT] ${step}${detailsStr}`);
};

interface ACHPaymentRequest {
  invoiceId: string;
}

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } }
    );

    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userError } = await supabaseClient.auth.getUser(token);
    
    if (userError || !userData.user) {
      return new Response(
        JSON.stringify({ error: "Invalid token" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { invoiceId }: ACHPaymentRequest = await req.json();
    logStep("ACH payment request received", { invoiceId });

    if (!invoiceId) {
      return new Response(
        JSON.stringify({ error: "Invoice ID is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Fetch the invoice
    const { data: invoice, error: invoiceError } = await supabaseClient
      .from("job_invoices")
      .select(`
        id,
        request_id,
        shop_id,
        total_amount,
        customer_email,
        line_items,
        shop:repair_shops(shop_name)
      `)
      .eq("id", invoiceId)
      .maybeSingle();

    if (invoiceError || !invoice) {
      logStep("Invoice not found", { error: invoiceError });
      return new Response(
        JSON.stringify({ error: "Invoice not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get request details for description
    const { data: requestData } = await supabaseClient
      .from("repair_requests")
      .select("vehicle_year, vehicle_make, vehicle_model")
      .eq("id", invoice.request_id)
      .maybeSingle();

    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) {
      throw new Error("STRIPE_SECRET_KEY is not set");
    }

    const stripe = new Stripe(stripeKey, { apiVersion: "2025-08-27.basil" });

    // Create Checkout Session with ACH payment method
    const vehicleDesc = requestData 
      ? `${requestData.vehicle_year} ${requestData.vehicle_make} ${requestData.vehicle_model}`
      : "Vehicle Repair";

    const shopName = (invoice.shop as any)?.shop_name || "Auto Shop";

    const session = await stripe.checkout.sessions.create({
      customer_email: invoice.customer_email || undefined,
      payment_method_types: ["us_bank_account"],
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: `Repair Service - ${vehicleDesc}`,
              description: `Invoice from ${shopName}`,
            },
            unit_amount: invoice.total_amount,
          },
          quantity: 1,
        },
      ],
      mode: "payment",
      payment_method_options: {
        us_bank_account: {
          financial_connections: {
            permissions: ["payment_method"],
          },
          verification_method: "instant",
        },
      },
      success_url: `${req.headers.get("origin") || "https://fiksup.lovable.app"}/my-requests?payment=success&method=ach`,
      cancel_url: `${req.headers.get("origin") || "https://fiksup.lovable.app"}/invoice/${invoice.request_id}?payment=cancelled`,
      metadata: {
        request_id: invoice.request_id,
        shop_id: invoice.shop_id,
        invoice_id: invoice.id,
        payment_method: "ach",
      },
    });

    logStep("ACH checkout session created", { sessionId: session.id });

    // Update invoice with ACH status
    const adminClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    await adminClient
      .from("job_invoices")
      .update({
        ach_status: "pending",
        stripe_payment_link: session.url,
      })
      .eq("id", invoiceId);

    // Create pending transaction record with 5% platform fee
    await adminClient
      .from("payment_transactions")
      .insert({
        invoice_id: invoiceId,
        shop_id: invoice.shop_id,
        payment_method: "ach",
        amount_cents: invoice.total_amount,
        fee_cents: Math.round(invoice.total_amount * 0.05), // 5% platform fee
        status: "pending",
        metadata: {
          checkout_session_id: session.id,
        },
      });

    return new Response(
      JSON.stringify({ url: session.url, sessionId: session.id }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    logStep("ERROR in create-ach-payment", { message: error.message });
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
