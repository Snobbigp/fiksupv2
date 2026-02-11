import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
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
    const { data: claimsData, error: claimsError } = await supabaseClient.auth.getClaims(token);
    if (claimsError || !claimsData?.claims?.sub) {
      return new Response(
        JSON.stringify({ error: "Invalid token" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    const userId = claimsData.claims.sub;

    const { invoiceId } = await req.json();

    if (!invoiceId) {
      return new Response(
        JSON.stringify({ error: "Invoice ID is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get the user's shop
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

    // Get the invoice and verify it belongs to this shop
    const adminClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const { data: invoice, error: invoiceError } = await adminClient
      .from("job_invoices")
      .select("*")
      .eq("id", invoiceId)
      .eq("shop_id", shop.id)
      .maybeSingle();

    if (invoiceError || !invoice) {
      console.error("Invoice lookup error:", invoiceError);
      return new Response(
        JSON.stringify({ error: "Invoice not found or not authorized" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get repair request details
    const { data: repairRequest } = await adminClient
      .from("repair_requests")
      .select("vehicle_year, vehicle_make, vehicle_model")
      .eq("id", invoice.request_id)
      .maybeSingle();

    // Get customer contact info
    const { data: contactInfo } = await supabaseClient
      .rpc("get_request_contact_info", { request_id: invoice.request_id });

    const customerEmail = contactInfo?.[0]?.email || invoice.customer_email;
    const customerName = contactInfo?.[0]?.full_name || "Customer";

    if (!customerEmail) {
      return new Response(
        JSON.stringify({ error: "No customer email available" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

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
    
    const lineItems = invoice.line_items as any[];
    const totalAmount = invoice.total_amount;
    const paymentMethod = invoice.payment_method;
    const stripePaymentLink = invoice.stripe_payment_link;
    const notes = invoice.notes;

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
    
    const vehicleInfo = repairRequest 
      ? `${repairRequest.vehicle_year} ${repairRequest.vehicle_make} ${repairRequest.vehicle_model || ""}`.trim()
      : "your vehicle";
    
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
          <p>Here's a reminder of your invoice for the repair work on your vehicle:</p>
          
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
      subject: `Reminder: Invoice from ${shop.shop_name} - $${(totalAmount / 100).toFixed(2)}`,
      html: emailHtml,
    });

    if (emailError) {
      console.error("Failed to resend invoice email:", emailError);
      return new Response(
        JSON.stringify({ error: "Failed to send email" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Invoice email resent to ${customerEmail} for invoice ${invoiceId}`);

    return new Response(
      JSON.stringify({ success: true, email: customerEmail }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("Error in resend-invoice-email:", error);
    return new Response(
      JSON.stringify({ error: "An error occurred processing your request" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
