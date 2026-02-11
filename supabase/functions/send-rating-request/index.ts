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
      console.error("No Authorization header provided");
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

    // Get user using the more reliable getUser method
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser();
    
    if (userError || !user) {
      console.error("Auth error:", userError);
      return new Response(
        JSON.stringify({ error: "Invalid token" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    
    const userId = user.id;
    console.log(`[send-rating-request] User authenticated: ${userId}`);

    const { requestId } = await req.json();

    if (!requestId) {
      return new Response(
        JSON.stringify({ error: "Request ID is required" }),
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

    // Use admin client for cross-user queries
    const adminClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // Get the repair request and verify it belongs to this shop
    const { data: repairRequest, error: requestError } = await adminClient
      .from("repair_requests")
      .select("id, vehicle_year, vehicle_make, vehicle_model, service_type, accepted_by_shop_id")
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

    // Get customer contact info
    const { data: contactInfo } = await supabaseClient
      .rpc("get_request_contact_info", { request_id: requestId });

    const customerEmail = contactInfo?.[0]?.email;
    const customerName = contactInfo?.[0]?.full_name || "Valued Customer";

    if (!customerEmail) {
      console.log("No customer email available for rating request");
      return new Response(
        JSON.stringify({ success: true, message: "No customer email available" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

    const vehicleInfo = `${repairRequest.vehicle_year} ${repairRequest.vehicle_make} ${repairRequest.vehicle_model || ""}`.trim();
    const ratingUrl = `https://fiksup.lovable.app/my-requests`;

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
          <h1 style="margin: 0; font-size: 24px;">Your Repair is Complete! 🎉</h1>
          <p style="margin: 8px 0 0 0; opacity: 0.9;">For your ${vehicleInfo}</p>
        </div>
        
        <div style="border: 1px solid #e5e7eb; border-top: none; padding: 24px; border-radius: 0 0 8px 8px;">
          <p>Hi ${customerName},</p>
          <p>Great news! <strong>${shop.shop_name}</strong> has completed the repair work on your vehicle.</p>
          
          <div style="background: #fef3c7; border: 1px solid #f59e0b; border-radius: 8px; padding: 16px; margin: 24px 0;">
            <p style="margin: 0; font-weight: 600; color: #92400e;">⭐ How was your experience?</p>
            <p style="margin: 8px 0 0 0; color: #78350f;">Your feedback helps other customers find great repair shops and helps ${shop.shop_name} improve their service.</p>
          </div>
          
          <div style="text-align: center; margin: 24px 0;">
            <a href="${ratingUrl}" style="display: inline-block; background: linear-gradient(135deg, #1e3a5f 0%, #2d5a87 100%); color: white; padding: 14px 28px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 16px;">Rate Your Experience</a>
          </div>
          
          <p style="color: #6b7280; font-size: 14px;">Click the button above to leave a rating for ${shop.shop_name}. It only takes a minute!</p>
          
          <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;">
          
          <div style="color: #6b7280; font-size: 14px;">
            <p style="margin: 0; font-weight: 600; color: #333;">${shop.shop_name}</p>
            ${shop.phone ? `<p style="margin: 4px 0 0 0;">📞 ${shop.phone}</p>` : ""}
            ${shop.email ? `<p style="margin: 4px 0 0 0;">✉️ ${shop.email}</p>` : ""}
          </div>
          
          <p style="margin-top: 24px; color: #6b7280; font-size: 12px;">
            This notification was sent via <a href="https://fiksup.lovable.app" style="color: #1e3a5f;">Fiksup</a>.
          </p>
        </div>
      </body>
      </html>
    `;

    const { error: emailError } = await resend.emails.send({
      from: "Fiksup <notifications@fiksup.com>",
      to: [customerEmail],
      subject: `Your repair is complete - Rate ${shop.shop_name}`,
      html: emailHtml,
    });

    if (emailError) {
      console.error("Failed to send rating request email:", emailError);
      return new Response(
        JSON.stringify({ error: "Failed to send email" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Rating request email sent to ${customerEmail} for request ${requestId}`);

    return new Response(
      JSON.stringify({ success: true, email: customerEmail }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("Error in send-rating-request:", error);
    return new Response(
      JSON.stringify({ error: "An error occurred processing your request" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
