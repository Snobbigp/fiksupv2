import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

// Dynamic CORS based on allowed origins
const getAllowedOrigins = () => [
  'https://zdpazrgacvpwxdxikchh.lovable.app',
  'https://fiksup.lovable.app',
  'https://www.fiksup.com',
  'https://fiksup.com',
  'http://localhost:5173',
  'http://localhost:3000',
];

const isAllowedOrigin = (origin: string | null): boolean => {
  if (!origin) return false;
  const allowedOrigins = getAllowedOrigins();
  if (allowedOrigins.includes(origin)) return true;
  // Allow all Lovable preview URLs (various patterns)
  if (origin.endsWith('.lovableproject.com')) return true;
  if (origin.endsWith('.lovable.app')) return true;
  if (origin.includes('.lovable.')) return true;
  if (origin.endsWith('.fiksup.com')) return true;
  return false;
};

const getCorsHeaders = (requestOrigin: string | null) => {
  const origin = isAllowedOrigin(requestOrigin) 
    ? requestOrigin 
    : getAllowedOrigins()[0];
    
  return {
    'Access-Control-Allow-Origin': origin!,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Credentials': 'true',
  };
};

interface NotifyShopsRequest {
  requestId: string;
  serviceType: string;
  vehicleInfo: string;
  city: string;
  state: string;
  urgency: string;
}

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[NOTIFY-SHOPS] ${step}${detailsStr}`);
};

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    logStep("Function started");

    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } }
    );

    // SECURITY: Authenticate the user
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      logStep("ERROR: No authorization header");
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: userData, error: userError } = await supabaseClient.auth.getUser(token);
    
    if (userError || !userData.user) {
      logStep("ERROR: Invalid authentication", { error: userError?.message });
      return new Response(
        JSON.stringify({ error: 'Invalid authentication' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    logStep("User authenticated", { userId: userData.user.id });

    const body: NotifyShopsRequest = await req.json();
    
    // Validate input
    const { requestId, serviceType, vehicleInfo, city, state, urgency } = body;
    if (!requestId || !serviceType || !city || !state) {
      throw new Error("Missing required fields");
    }
    
    logStep("Request data received", { requestId, serviceType, city, state });

    // SECURITY: Verify the user owns this repair request
    const { data: request, error: requestError } = await supabaseClient
      .from("repair_requests")
      .select("user_id")
      .eq("id", requestId)
      .single();

    if (requestError || !request) {
      logStep("ERROR: Request not found", { requestId });
      return new Response(
        JSON.stringify({ error: 'Request not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (request.user_id !== userData.user.id) {
      logStep("ERROR: User does not own this request", { userId: userData.user.id, requestUserId: request.user_id });
      return new Response(
        JSON.stringify({ error: 'Forbidden' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get all subscribed repair shops with their shop email
    const { data: shops, error: shopsError } = await supabaseClient
      .from("repair_shops")
      .select("id, shop_name, user_id, email")
      .eq("subscription_status", "active");

    if (shopsError) {
      logStep("Error fetching shops", { error: shopsError.message });
      throw new Error(`Failed to fetch shops: ${shopsError.message}`);
    }

    if (!shops || shops.length === 0) {
      logStep("No subscribed shops found");
      return new Response(JSON.stringify({ message: "No subscribed shops to notify" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    logStep("Found subscribed shops", { count: shops.length });

    // Get emails for each shop - prioritize shop profile email, fallback to user profile email
    const shopEmails: { email: string; shopName: string }[] = [];
    
    for (const shop of shops) {
      // First check if shop has a dedicated email in their profile
      if (shop.email) {
        shopEmails.push({ email: shop.email, shopName: shop.shop_name });
        continue;
      }
      
      // Fallback to user's profile email
      const { data: profile, error: profileError } = await supabaseClient
        .from("profiles")
        .select("email")
        .eq("id", shop.user_id)
        .single();

      if (!profileError && profile?.email) {
        shopEmails.push({ email: profile.email, shopName: shop.shop_name });
      }
    }

    logStep("Collected shop emails", { count: shopEmails.length });

    if (shopEmails.length === 0) {
      logStep("No valid emails found for shops");
      return new Response(JSON.stringify({ message: "No valid emails to send to" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Format service type for display - sanitize input
    const formatServiceType = (type: string) => {
      // Sanitize: only allow alphanumeric and underscores
      const sanitized = type.replace(/[^a-zA-Z0-9_]/g, '');
      return sanitized.split('_').map(word => 
        word.charAt(0).toUpperCase() + word.slice(1)
      ).join(' ');
    };

    // Sanitize other inputs for email content
    const sanitizeForHtml = (str: string) => {
      return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;')
        .substring(0, 200); // Limit length
    };

    const safeCity = sanitizeForHtml(city);
    const safeState = sanitizeForHtml(state);
    const safeVehicleInfo = sanitizeForHtml(vehicleInfo || 'Not specified');
    const safeUrgency = sanitizeForHtml(urgency || 'Normal');

    // Always use production URL for email links
    const appUrl = "https://fiksup.com";
    const loginUrl = `${appUrl}/auth?return=/browse`;

    // Send emails to all subscribed shops
    const emailResults: { email: string; success: boolean; error?: string; response?: any }[] = [];
    
    for (const { email, shopName } of shopEmails) {
      try {
        logStep("Sending email", { to: email, shopName });
        
        const emailResponse = await resend.emails.send({
          from: "FIKSUP™ <notifications@fiksup.com>",
          to: [email],
          subject: `New Repair Request in ${safeCity}, ${safeState}`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h1 style="color: #333;">New Repair Request Available!</h1>
              <p>Hello ${sanitizeForHtml(shopName)},</p>
              <p>A new repair request has been submitted in your service area:</p>
              
              <div style="background-color: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <p><strong>Service Type:</strong> ${formatServiceType(serviceType)}</p>
                <p><strong>Vehicle:</strong> ${safeVehicleInfo}</p>
                <p><strong>Location:</strong> ${safeCity}, ${safeState}</p>
                <p><strong>Urgency:</strong> ${safeUrgency.charAt(0).toUpperCase() + safeUrgency.slice(1)}</p>
              </div>
              
              <p>Log in to your dashboard to view the full details and accept this job:</p>
              
              <a href="${loginUrl}" style="display: inline-block; background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 16px 0;">
                View Request
              </a>
              
              <p style="color: #666; font-size: 14px; margin-top: 30px;">
                You're receiving this email because you have an active subscription with FIKSUP™.
              </p>
            </div>
          `,
        });
        
        logStep("Email sent successfully", { to: email, response: emailResponse });
        emailResults.push({ email, success: true, response: emailResponse });
      } catch (emailError: any) {
        logStep("Email send failed", { to: email, error: emailError.message, details: emailError });
        emailResults.push({ email, success: false, error: emailError.message });
      }
    }

    const successCount = emailResults.filter(r => r.success).length;
    const failCount = emailResults.filter(r => !r.success).length;

    logStep("Emails completed", { successCount, failCount, results: emailResults });

    return new Response(
      JSON.stringify({ 
        message: `Notifications sent to ${successCount} shops`,
        successCount,
        failCount 
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error: any) {
    logStep("ERROR", { message: error.message });
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
