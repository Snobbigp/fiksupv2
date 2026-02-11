import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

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
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Credentials': 'true',
  };
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[DAILY-DIGEST] ${step}${detailsStr}`);
};

const formatServiceType = (type: string) => {
  return type.replace(/[^a-zA-Z0-9-_]/g, '').split('-').map(word => 
    word.charAt(0).toUpperCase() + word.slice(1)
  ).join(' ');
};

const sanitizeForHtml = (str: string) => {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
    .substring(0, 200);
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

    // Get all pending repair requests
    const { data: requests, error: requestsError } = await supabaseClient
      .from("repair_requests")
      .select("*")
      .eq("status", "not reviewed")
      .order("urgency", { ascending: true })
      .order("created_at", { ascending: false });

    if (requestsError) {
      throw new Error(`Failed to fetch requests: ${requestsError.message}`);
    }

    if (!requests || requests.length === 0) {
      logStep("No pending requests found");
      return new Response(JSON.stringify({ message: "No pending requests to digest" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    logStep("Found pending requests", { count: requests.length });

    // Get all subscribed repair shops with email
    const { data: shops, error: shopsError } = await supabaseClient
      .from("repair_shops")
      .select("id, shop_name, user_id, email, city, state")
      .eq("subscription_status", "active");

    if (shopsError) {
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

    // Get emails for each shop
    const shopEmails: { email: string; shopName: string; city?: string; state?: string }[] = [];
    
    for (const shop of shops) {
      // Prioritize shop profile email, fallback to user profile email
      if (shop.email) {
        shopEmails.push({ 
          email: shop.email, 
          shopName: shop.shop_name,
          city: shop.city,
          state: shop.state
        });
        continue;
      }
      
      const { data: profile, error: profileError } = await supabaseClient
        .from("profiles")
        .select("email")
        .eq("id", shop.user_id)
        .single();

      if (!profileError && profile?.email) {
        shopEmails.push({ 
          email: profile.email, 
          shopName: shop.shop_name,
          city: shop.city,
          state: shop.state
        });
      }
    }

    logStep("Collected shop emails", { count: shopEmails.length });

    if (shopEmails.length === 0) {
      return new Response(JSON.stringify({ message: "No valid emails to send to" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Group requests by urgency
    const urgentRequests = requests.filter(r => r.urgency === 'urgent');
    const highRequests = requests.filter(r => r.urgency === 'high');
    const normalRequests = requests.filter(r => r.urgency === 'normal');

    // Build request rows HTML
    const buildRequestRow = (request: any) => `
      <tr style="border-bottom: 1px solid #eee;">
        <td style="padding: 12px 8px; font-size: 14px;">${formatServiceType(request.service_type)}</td>
        <td style="padding: 12px 8px; font-size: 14px;">${request.vehicle_year} ${sanitizeForHtml(request.vehicle_make)} ${sanitizeForHtml(request.vehicle_model)}</td>
        <td style="padding: 12px 8px; font-size: 14px;">${sanitizeForHtml(request.city)}, ${sanitizeForHtml(request.state)}</td>
        <td style="padding: 12px 8px; font-size: 14px;">
          <span style="padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: 600; ${
            request.urgency === 'urgent' ? 'background: #fee2e2; color: #dc2626;' :
            request.urgency === 'high' ? 'background: #fef3c7; color: #d97706;' :
            'background: #e0f2fe; color: #0284c7;'
          }">${request.urgency.toUpperCase()}</span>
        </td>
      </tr>
    `;

    const appUrl = "https://zdpazrgacvpwxdxikchh.lovable.app";

    // Send emails to all subscribed shops
    const emailPromises = shopEmails.map(({ email, shopName }) => {
      return resend.emails.send({
        from: "FiksUp <notifications@fiksup.com>",
        to: [email],
        subject: `📋 Daily Digest: ${requests.length} Pending Repair Requests`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 700px; margin: 0 auto; background: #ffffff;">
            <div style="background: linear-gradient(135deg, #f97316, #ea580c); padding: 30px; text-align: center;">
              <h1 style="color: white; margin: 0; font-size: 24px;">Daily Repair Request Digest</h1>
              <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0;">Hello ${sanitizeForHtml(shopName)}!</p>
            </div>
            
            <div style="padding: 30px;">
              <div style="background: #f8fafc; border-radius: 8px; padding: 20px; margin-bottom: 24px;">
                <h2 style="margin: 0 0 16px 0; font-size: 18px; color: #1e293b;">Summary</h2>
                <div style="display: flex; gap: 16px;">
                  <div style="flex: 1; text-align: center; padding: 16px; background: white; border-radius: 8px;">
                    <div style="font-size: 32px; font-weight: bold; color: #f97316;">${requests.length}</div>
                    <div style="font-size: 14px; color: #64748b;">Total Pending</div>
                  </div>
                  ${urgentRequests.length > 0 ? `
                  <div style="flex: 1; text-align: center; padding: 16px; background: #fef2f2; border-radius: 8px;">
                    <div style="font-size: 32px; font-weight: bold; color: #dc2626;">${urgentRequests.length}</div>
                    <div style="font-size: 14px; color: #64748b;">Urgent</div>
                  </div>
                  ` : ''}
                  ${highRequests.length > 0 ? `
                  <div style="flex: 1; text-align: center; padding: 16px; background: #fffbeb; border-radius: 8px;">
                    <div style="font-size: 32px; font-weight: bold; color: #d97706;">${highRequests.length}</div>
                    <div style="font-size: 14px; color: #64748b;">High Priority</div>
                  </div>
                  ` : ''}
                </div>
              </div>

              <h2 style="margin: 0 0 16px 0; font-size: 18px; color: #1e293b;">Pending Requests</h2>
              <table style="width: 100%; border-collapse: collapse; background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
                <thead>
                  <tr style="background: #f1f5f9;">
                    <th style="padding: 12px 8px; text-align: left; font-size: 12px; font-weight: 600; color: #64748b; text-transform: uppercase;">Service</th>
                    <th style="padding: 12px 8px; text-align: left; font-size: 12px; font-weight: 600; color: #64748b; text-transform: uppercase;">Vehicle</th>
                    <th style="padding: 12px 8px; text-align: left; font-size: 12px; font-weight: 600; color: #64748b; text-transform: uppercase;">Location</th>
                    <th style="padding: 12px 8px; text-align: left; font-size: 12px; font-weight: 600; color: #64748b; text-transform: uppercase;">Urgency</th>
                  </tr>
                </thead>
                <tbody>
                  ${requests.slice(0, 10).map(buildRequestRow).join('')}
                </tbody>
              </table>
              
              ${requests.length > 10 ? `<p style="text-align: center; color: #64748b; font-size: 14px; margin-top: 12px;">And ${requests.length - 10} more requests...</p>` : ''}
              
              <div style="text-align: center; margin-top: 30px;">
                <a href="${appUrl}/browse" style="display: inline-block; background: #f97316; color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">
                  View All Requests
                </a>
              </div>
            </div>
            
            <div style="background: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0;">
              <p style="color: #64748b; font-size: 12px; margin: 0;">
                You're receiving this email because you have an active subscription with Fiksup.<br>
                <a href="${appUrl}/dashboard" style="color: #f97316;">Manage your preferences</a>
              </p>
            </div>
          </div>
        `,
      });
    });

    const results = await Promise.allSettled(emailPromises);
    const successCount = results.filter(r => r.status === "fulfilled").length;
    const failCount = results.filter(r => r.status === "rejected").length;

    logStep("Emails sent", { successCount, failCount });

    return new Response(
      JSON.stringify({ 
        message: `Daily digest sent to ${successCount} shops`,
        requestCount: requests.length,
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
