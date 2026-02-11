import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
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
  console.log(`[MARK-CASH-PAID] ${step}${detailsStr}`);
};

interface MarkCashPaidRequest {
  invoiceId: string;
  notes?: string;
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

    const userId = userData.user.id;
    const { invoiceId, notes }: MarkCashPaidRequest = await req.json();
    logStep("Mark cash paid request received", { invoiceId, userId });

    if (!invoiceId) {
      return new Response(
        JSON.stringify({ error: "Invoice ID is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Verify the user owns the shop that created this invoice
    const { data: shop, error: shopError } = await supabaseClient
      .from("repair_shops")
      .select("id")
      .eq("user_id", userId)
      .maybeSingle();

    if (shopError || !shop) {
      return new Response(
        JSON.stringify({ error: "Shop not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check if invoice exists and belongs to this shop
    const { data: invoice, error: invoiceError } = await supabaseClient
      .from("job_invoices")
      .select("id, request_id, total_amount, payment_method, shop_id, notes")
      .eq("id", invoiceId)
      .eq("shop_id", shop.id)
      .maybeSingle();

    if (invoiceError || !invoice) {
      logStep("Invoice not found or not owned by shop", { error: invoiceError });
      return new Response(
        JSON.stringify({ error: "Invoice not found or not authorized" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Use admin client for updates
    const adminClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const now = new Date().toISOString();

    // Update invoice status
    const { error: updateError } = await adminClient
      .from("job_invoices")
      .update({
        payment_status: "paid",
        payment_completed_at: now,
        notes: notes || invoice.notes,
      })
      .eq("id", invoiceId);

    if (updateError) {
      logStep("Error updating invoice", { error: updateError });
      throw new Error("Failed to update invoice");
    }

    // Create transaction record for cash payment with 5% platform fee
    const platformFee = Math.round(invoice.total_amount * 0.05); // 5% platform fee
    const { error: txError } = await adminClient
      .from("payment_transactions")
      .insert({
        invoice_id: invoiceId,
        shop_id: shop.id,
        payment_method: "cash",
        amount_cents: invoice.total_amount,
        fee_cents: platformFee,
        status: "succeeded",
        metadata: {
          marked_paid_by: userId,
          marked_paid_at: now,
          notes: notes,
        },
      });

    if (txError) {
      logStep("Error creating transaction", { error: txError });
    }

    // Update repair request status
    await adminClient
      .from("repair_requests")
      .update({ 
        status: "work completed",
        payment_processed_at: now,
      })
      .eq("id", invoice.request_id);

    logStep("Cash payment recorded successfully", { invoiceId });

    return new Response(
      JSON.stringify({ success: true, message: "Payment recorded successfully" }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    logStep("ERROR in mark-cash-paid", { message: error.message });
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
