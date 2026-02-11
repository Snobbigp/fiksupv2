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
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, stripe-signature',
    'Access-Control-Allow-Credentials': 'true',
  };
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[STRIPE-WEBHOOK] ${step}${detailsStr}`);
};

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
    
    if (!stripeKey) {
      throw new Error("STRIPE_SECRET_KEY is not set");
    }

    const stripe = new Stripe(stripeKey, { apiVersion: "2025-08-27.basil" });
    
    // Get the raw body and signature
    const body = await req.text();
    const signature = req.headers.get("stripe-signature");
    
    let event: Stripe.Event;
    
    // If webhook secret is configured, verify signature
    if (webhookSecret && signature) {
      try {
        event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
        logStep("Webhook signature verified", { eventId: event.id, type: event.type });
      } catch (err: any) {
        logStep("Webhook signature verification failed", { error: err.message });
        return new Response(
          JSON.stringify({ error: "Webhook signature verification failed" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    } else {
      // Parse event without verification (for development)
      event = JSON.parse(body);
      logStep("Webhook received (unverified)", { eventId: event.id, type: event.type });
    }

    // Initialize admin Supabase client
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // Calculate platform fee - flat 5% on all invoices
    const calculatePlatformFee = (amountCents: number): number => {
      return Math.round(amountCents * 0.05); // 5% platform fee
    };

    // Handle different event types
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        logStep("Processing checkout.session.completed", { 
          sessionId: session.id,
          metadata: session.metadata 
        });

        const requestId = session.metadata?.request_id;
        const shopId = session.metadata?.shop_id;

        if (requestId && shopId) {
          const amountTotal = session.amount_total || 0;
          const paymentMethod = session.payment_method_types?.[0] === "us_bank_account" ? "ach" : "card";
          const platformFee = calculatePlatformFee(amountTotal);

          // Update invoice payment status
          const { error: invoiceError } = await supabaseAdmin
            .from("job_invoices")
            .update({
              payment_status: "paid",
              payment_completed_at: new Date().toISOString(),
              stripe_payment_link: null, // Clear the payment link
              transaction_fee_cents: platformFee,
            })
            .eq("request_id", requestId)
            .eq("shop_id", shopId);

          if (invoiceError) {
            logStep("Error updating invoice", { error: invoiceError });
          } else {
            logStep("Invoice marked as paid", { requestId, shopId });
          }

          // Get the invoice ID for transaction record
          const { data: invoiceData } = await supabaseAdmin
            .from("job_invoices")
            .select("id")
            .eq("request_id", requestId)
            .eq("shop_id", shopId)
            .maybeSingle();

          if (invoiceData) {
            // Create payment transaction record
            const { error: txError } = await supabaseAdmin
              .from("payment_transactions")
              .insert({
                invoice_id: invoiceData.id,
                shop_id: shopId,
                payment_method: paymentMethod,
                amount_cents: amountTotal,
                fee_cents: platformFee,
                status: "succeeded",
                stripe_payment_intent_id: session.payment_intent as string,
                metadata: {
                  checkout_session_id: session.id,
                  customer_email: session.customer_email,
                },
              });

            if (txError) {
              logStep("Error creating transaction", { error: txError });
            } else {
              logStep("Transaction recorded", { invoiceId: invoiceData.id });
            }
          }

          // Update repair request status
          await supabaseAdmin
            .from("repair_requests")
            .update({ 
              status: "work completed",
              payment_processed_at: new Date().toISOString(),
            })
            .eq("id", requestId);
        }
        break;
      }

      case "payment_intent.succeeded": {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        logStep("Processing payment_intent.succeeded", { 
          paymentIntentId: paymentIntent.id 
        });

        // Update any pending transactions with this payment intent
        const { error } = await supabaseAdmin
          .from("payment_transactions")
          .update({ status: "succeeded" })
          .eq("stripe_payment_intent_id", paymentIntent.id)
          .eq("status", "processing");

        if (error) {
          logStep("Error updating transaction", { error });
        }
        break;
      }

      case "payment_intent.payment_failed": {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        logStep("Processing payment_intent.payment_failed", { 
          paymentIntentId: paymentIntent.id,
          error: paymentIntent.last_payment_error?.message 
        });

        // Update transaction status to failed
        const { error } = await supabaseAdmin
          .from("payment_transactions")
          .update({ 
            status: "failed",
            metadata: {
              failure_message: paymentIntent.last_payment_error?.message,
              failure_code: paymentIntent.last_payment_error?.code,
            }
          })
          .eq("stripe_payment_intent_id", paymentIntent.id);

        if (error) {
          logStep("Error updating transaction", { error });
        }
        break;
      }

      case "charge.refunded": {
        const charge = event.data.object as Stripe.Charge;
        logStep("Processing charge.refunded", { 
          chargeId: charge.id,
          amountRefunded: charge.amount_refunded 
        });

        // Update transaction status
        const { data: txData, error: findError } = await supabaseAdmin
          .from("payment_transactions")
          .select("id, invoice_id")
          .eq("stripe_charge_id", charge.id)
          .maybeSingle();

        if (txData) {
          await supabaseAdmin
            .from("payment_transactions")
            .update({ status: "refunded" })
            .eq("id", txData.id);

          // Also update the invoice status
          await supabaseAdmin
            .from("job_invoices")
            .update({ payment_status: "refunded" })
            .eq("id", txData.invoice_id);

          logStep("Transaction and invoice marked as refunded");
        }
        break;
      }

      default:
        logStep("Unhandled event type", { type: event.type });
    }

    return new Response(
      JSON.stringify({ received: true }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    logStep("ERROR in stripe-webhook", { message: error.message });
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
