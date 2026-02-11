import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { Resend } from "https://esm.sh/resend@4.0.0";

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

interface LineItem {
  description: string;
  amount: number; // in cents
  type?: string;
}

interface InvoiceRequest {
  requestId: string;
  lineItems: LineItem[];
  paymentMethod: "card" | "cash" | "financing";
  notes?: string;
  sendEmail?: boolean;
  customerEmail?: string;
  customerPhone?: string;
}

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Initialize Supabase client with user's auth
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

    // Validate user
    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabaseClient.auth.getClaims(token);
    if (claimsError || !claimsData?.claims?.sub) {
      return new Response(
        JSON.stringify({ error: "Invalid token" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    const userId = claimsData.claims.sub;

    // Parse request body
    const { requestId, lineItems, paymentMethod, notes, sendEmail = true, customerEmail: providedEmail, customerPhone: providedPhone }: InvoiceRequest = await req.json();

    // Validate input
    if (!requestId || !lineItems || lineItems.length === 0) {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get the user's shop with full details
    const { data: shop, error: shopError } = await supabaseClient
      .from("repair_shops")
      .select("id, shop_name, phone, email, address, city, state, zip_code")
      .eq("user_id", userId)
      .maybeSingle();

    if (shopError || !shop) {
      console.error("Shop lookup error:", shopError);
      return new Response(
        JSON.stringify({ error: "Shop not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Verify the request is accepted by this shop
    const { data: repairRequest, error: requestError } = await supabaseClient
      .from("repair_requests")
      .select("id, user_id, accepted_by_shop_id, vehicle_year, vehicle_make, vehicle_model, service_type")
      .eq("id", requestId)
      .eq("accepted_by_shop_id", shop.id)
      .maybeSingle();

    if (requestError || !repairRequest) {
      console.error("Request lookup error:", requestError);
      return new Response(
        JSON.stringify({ error: "Request not found or not assigned to your shop" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get customer contact info from database
    const { data: contactInfo } = await supabaseClient
      .rpc("get_request_contact_info", { request_id: requestId });

    // Use provided email/phone if given, otherwise use from database
    const customerEmail = providedEmail?.trim() || contactInfo?.[0]?.email;
    const customerName = contactInfo?.[0]?.full_name || "Customer";
    
    // Validate email format if provided
    if (customerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
      return new Response(
        JSON.stringify({ error: "Invalid email format" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Calculate total
    const totalAmount = lineItems.reduce((sum, item) => sum + item.amount, 0);

    let stripePaymentLink: string | null = null;
    let stripeInvoiceId: string | null = null;

    // Handle card payments with Stripe
    if (paymentMethod === "card") {
      const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", {
        apiVersion: "2025-08-27.basil",
      });

      // Build session config - only include customer_email if valid
      const sessionConfig: any = {
        line_items: lineItems.map((item) => ({
          price_data: {
            currency: "usd",
            product_data: {
              name: item.description,
            },
            unit_amount: item.amount,
          },
          quantity: 1,
        })),
        mode: "payment",
        success_url: `${req.headers.get("origin") || "https://fiksup.lovable.app"}/my-requests?payment=success`,
        cancel_url: `${req.headers.get("origin") || "https://fiksup.lovable.app"}/my-requests?payment=cancelled`,
        metadata: {
          request_id: requestId,
          shop_id: shop.id,
        },
      };

      // Only add customer_email if it's a valid email
      if (customerEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
        sessionConfig.customer_email = customerEmail;
      }

      const session = await stripe.checkout.sessions.create(sessionConfig);

      stripePaymentLink = session.url;
      stripeInvoiceId = session.id;
    }

    // Use admin client for insert
    const adminClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // Check for existing invoice
    const { data: existingInvoice } = await adminClient
      .from("job_invoices")
      .select("id")
      .eq("request_id", requestId)
      .eq("shop_id", shop.id)
      .maybeSingle();

    let invoiceId: string;

    if (existingInvoice) {
      // Update existing invoice
      const { error: updateError } = await adminClient
        .from("job_invoices")
        .update({
          customer_email: customerEmail,
          stripe_invoice_id: stripeInvoiceId,
          stripe_payment_link: stripePaymentLink,
          total_amount: totalAmount,
          line_items: lineItems,
          payment_method: paymentMethod,
          payment_status: "pending",
          status: "sent",
          notes: notes || null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", existingInvoice.id);

      if (updateError) {
        console.error("Invoice update error:", updateError);
        throw new Error("Failed to update invoice");
      }
      invoiceId = existingInvoice.id;
    } else {
      // Create new invoice
      const { data: newInvoice, error: insertError } = await adminClient
        .from("job_invoices")
        .insert({
          request_id: requestId,
          shop_id: shop.id,
          customer_email: customerEmail,
          stripe_invoice_id: stripeInvoiceId,
          stripe_payment_link: stripePaymentLink,
          total_amount: totalAmount,
          line_items: lineItems,
          payment_method: paymentMethod,
          payment_status: "pending",
          status: "sent",
          notes: notes || null,
        })
        .select("id")
        .single();

      if (insertError) {
        console.error("Invoice insert error:", insertError);
        throw new Error("Failed to create invoice");
      }
      invoiceId = newInvoice.id;
    }

    // Update repair request status
    await adminClient
      .from("repair_requests")
      .update({ status: "invoiced" })
      .eq("id", requestId);

    // Send email notification to customer (only if sendEmail is true)
    if (customerEmail && sendEmail) {
      try {
        const resend = new Resend(Deno.env.get("RESEND_API_KEY"));
        
        // HTML escaping function to prevent XSS in email content
        const escapeHtml = (str: string): string => {
          return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
        };
        
        // Build line items HTML with sanitized descriptions
        const lineItemsHtml = lineItems
          .filter(item => item.type !== "tax")
          .map(item => `
            <tr>
              <td style="padding: 8px 0; border-bottom: 1px solid #eee;">${escapeHtml(item.description)}</td>
              <td style="padding: 8px 0; border-bottom: 1px solid #eee; text-align: right;">$${(item.amount / 100).toFixed(2)}</td>
            </tr>
          `).join("");
        
        const taxItem = lineItems.find(item => item.type === "tax");
        const subtotal = lineItems.filter(item => item.type !== "tax").reduce((sum, item) => sum + item.amount, 0);
        
        const vehicleInfo = `${repairRequest.vehicle_year} ${repairRequest.vehicle_make} ${repairRequest.vehicle_model || ""}`.trim();
        
        let paymentInstructions = "";
        if (paymentMethod === "card" && stripePaymentLink) {
          paymentInstructions = `
            <div style="background: #f0fdf4; border: 1px solid #22c55e; border-radius: 8px; padding: 16px; margin: 24px 0;">
              <p style="margin: 0 0 12px 0; font-weight: 600; color: #166534;">Pay Online</p>
              <a href="${stripePaymentLink}" style="display: inline-block; background: #22c55e; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: 500;">Pay Now - $${(totalAmount / 100).toFixed(2)}</a>
            </div>
          `;
        } else if (paymentMethod === "cash") {
          paymentInstructions = `
            <div style="background: #fefce8; border: 1px solid #eab308; border-radius: 8px; padding: 16px; margin: 24px 0;">
              <p style="margin: 0; font-weight: 600; color: #854d0e;">💵 Cash Payment</p>
              <p style="margin: 8px 0 0 0; color: #713f12;">Please pay $${(totalAmount / 100).toFixed(2)} when you pick up your vehicle.</p>
            </div>
          `;
        } else if (paymentMethod === "financing") {
          paymentInstructions = `
            <div style="background: #eff6ff; border: 1px solid #3b82f6; border-radius: 8px; padding: 16px; margin: 24px 0;">
              <p style="margin: 0; font-weight: 600; color: #1e40af;">📋 Financing</p>
              <p style="margin: 8px 0 0 0; color: #1e3a8a;">The shop will contact you to discuss financing options for the total of $${(totalAmount / 100).toFixed(2)}.</p>
            </div>
          `;
        }
        
        const shopAddress = [shop.address, shop.city, shop.state, shop.zip_code].filter(Boolean).join(", ");

        const emailHtml = `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
          </head>
          <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="text-align: center; padding: 16px 0; margin-bottom: 8px;">
              <span style="font-size: 28px; font-weight: 800; color: #1e3a5f; letter-spacing: -1px;">FIKS</span><span style="font-size: 28px; font-weight: 800; color: #f59e0b; letter-spacing: -1px;">UP</span>
            </div>
            <div style="background: linear-gradient(135deg, #1e3a5f 0%, #2d5a87 100%); color: white; padding: 24px; border-radius: 8px 8px 0 0;">
              <h1 style="margin: 0; font-size: 24px;">Invoice from ${shop.shop_name}</h1>
              <p style="margin: 8px 0 0 0; opacity: 0.9;">For your ${vehicleInfo}</p>
            </div>
            
            <div style="border: 1px solid #e5e7eb; border-top: none; padding: 24px; border-radius: 0 0 8px 8px;">
              <p>Hi ${customerName},</p>
              <p>Here's your invoice for the repair work on your vehicle:</p>
              
              <table style="width: 100%; border-collapse: collapse; margin: 24px 0;">
                <thead>
                  <tr style="border-bottom: 2px solid #1e3a5f;">
                    <th style="text-align: left; padding: 8px 0;">Description</th>
                    <th style="text-align: right; padding: 8px 0;">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  ${lineItemsHtml}
                </tbody>
                <tfoot>
                  <tr>
                    <td style="padding: 8px 0; font-weight: 500;">Subtotal</td>
                    <td style="padding: 8px 0; text-align: right;">$${(subtotal / 100).toFixed(2)}</td>
                  </tr>
                  ${taxItem ? `
                  <tr>
                    <td style="padding: 8px 0;">${escapeHtml(taxItem.description)}</td>
                    <td style="padding: 8px 0; text-align: right;">$${(taxItem.amount / 100).toFixed(2)}</td>
                  </tr>
                  ` : ""}
                  <tr style="border-top: 2px solid #1e3a5f;">
                    <td style="padding: 12px 0; font-size: 18px; font-weight: 700;">Total</td>
                    <td style="padding: 12px 0; font-size: 18px; font-weight: 700; text-align: right;">$${(totalAmount / 100).toFixed(2)}</td>
                  </tr>
                </tfoot>
              </table>
              
              ${paymentInstructions}
              
              ${notes ? `
              <div style="background: #f9fafb; border-radius: 8px; padding: 16px; margin: 24px 0;">
                <p style="margin: 0; font-weight: 600;">Notes from the shop:</p>
                <p style="margin: 8px 0 0 0; color: #6b7280;">${escapeHtml(notes)}</p>
              </div>
              ` : ""}
              
              <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;">
              
              <div style="color: #6b7280; font-size: 14px;">
                <p style="margin: 0; font-weight: 600; color: #333;">${shop.shop_name}</p>
                ${shopAddress ? `<p style="margin: 4px 0 0 0;">${shopAddress}</p>` : ""}
                ${shop.phone ? `<p style="margin: 4px 0 0 0;">📞 ${shop.phone}</p>` : ""}
                ${shop.email ? `<p style="margin: 4px 0 0 0;">✉️ ${shop.email}</p>` : ""}
              </div>
              
              <p style="margin-top: 24px; color: #6b7280; font-size: 12px;">
                This invoice was sent via <a href="https://fiksup.lovable.app" style="color: #1e3a5f;">Fiksup</a>.
              </p>
            </div>
          </body>
          </html>
        `;

        const { error: emailError } = await resend.emails.send({
          from: "Fiksup <notifications@fiksup.com>",
          to: [customerEmail],
          subject: `Invoice from ${shop.shop_name} - $${(totalAmount / 100).toFixed(2)}`,
          html: emailHtml,
        });

        if (emailError) {
          console.error("Failed to send invoice email:", emailError);
          // Don't fail the whole request if email fails
        } else {
          console.log(`Invoice email sent to ${customerEmail}`);
        }
      } catch (emailError) {
        console.error("Error sending invoice email:", emailError);
        // Don't fail the whole request if email fails
      }
    }

    console.log(`Invoice ${invoiceId} created for request ${requestId} with payment method ${paymentMethod}`);

    return new Response(
      JSON.stringify({
        invoiceId,
        paymentUrl: stripePaymentLink,
        status: "sent",
        paymentMethod,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error: any) {
    console.error("Error in create-job-invoice:", error);
    return new Response(
      JSON.stringify({ error: "An error occurred processing your request" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
