import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

// Dynamic CORS based on allowed origins
const getAllowedOrigins = () => [
  'https://zdpazrgacvpwxdxikchh.lovable.app',
  'https://fiksup.com',
  'https://www.fiksup.com',
  'https://fiksup.lovable.app',
  'http://localhost:5173',
  'http://localhost:3000',
];

const isAllowedOrigin = (origin: string | null): boolean => {
  if (!origin) return false;
  const allowedOrigins = getAllowedOrigins();
  if (allowedOrigins.includes(origin)) return true;
  // Allow Lovable preview URLs
  if (origin.endsWith('.lovableproject.com')) return true;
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
  console.log(`[CHECK-SUBSCRIPTION] ${step}${detailsStr}`);
};

// Price IDs mapping
const PRICE_TIERS: Record<string, string> = {
  "price_1Sf4PyCr4LdLjId0APmb0kCg": "monthly",
  "price_1Sf4QPCr4LdLjId0eCXqT4PH": "annual",
};

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseAdmin = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    { auth: { persistSession: false } }
  );

  try {
    logStep("Function started");

    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) throw new Error("STRIPE_SECRET_KEY is not set");

    // Extract token from Authorization header and validate directly
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      logStep("No authorization header - returning not subscribed");
      return new Response(JSON.stringify({ subscribed: false }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }
    
    const token = authHeader.replace("Bearer ", "");
    logStep("Token extracted, validating user");
    
    // Use service role client to validate the token
    const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(token);
    if (userError || !userData.user?.email) {
      logStep("Auth validation failed - returning not subscribed", { error: userError?.message });
      return new Response(JSON.stringify({ subscribed: false }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }
    const user = userData.user;
    const userEmail = user.email!; // Already validated above
    logStep("User authenticated", { userId: user.id, email: userEmail });

    const stripe = new Stripe(stripeKey, { apiVersion: "2025-08-27.basil" });
    const customers = await stripe.customers.list({ email: user.email, limit: 1 });

    if (customers.data.length === 0) {
      logStep("No Stripe customer found");
      return new Response(JSON.stringify({ subscribed: false }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const customerId = customers.data[0].id;
    logStep("Found Stripe customer", { customerId });

    const subscriptions = await stripe.subscriptions.list({
      customer: customerId,
      status: "active",
      limit: 1,
    });

    const hasActiveSub = subscriptions.data.length > 0;
    let subscriptionTier = null;
    let subscriptionEnd = null;

    if (hasActiveSub) {
      const subscription = subscriptions.data[0];
      subscriptionEnd = new Date(subscription.current_period_end * 1000).toISOString();
      const priceId = subscription.items.data[0].price.id;
      subscriptionTier = PRICE_TIERS[priceId] || "unknown";
      logStep("Active subscription found", { subscriptionId: subscription.id, tier: subscriptionTier });

      // Update repair_shops table
      await supabaseAdmin
        .from("repair_shops")
        .update({
          stripe_customer_id: customerId,
          subscription_status: "active",
          subscription_tier: subscriptionTier,
          subscription_end: subscriptionEnd,
        })
        .eq("user_id", user.id);
    } else {
      logStep("No active subscription");
      // Update status to inactive if they were previously subscribed
      await supabaseAdmin
        .from("repair_shops")
        .update({
          subscription_status: "inactive",
        })
        .eq("user_id", user.id);
    }

    return new Response(JSON.stringify({
      subscribed: hasActiveSub,
      subscription_tier: subscriptionTier,
      subscription_end: subscriptionEnd,
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR", { message: errorMessage });
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
