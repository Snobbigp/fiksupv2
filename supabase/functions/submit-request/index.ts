import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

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

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

// Input validation schema
const RepairRequestSchema = z.object({
  user_id: z.string().uuid().nullable().optional(),
  vehicle_year: z.number().int().min(1900).max(new Date().getFullYear() + 2),
  vehicle_make: z.string().min(1).max(50),
  vehicle_model: z.string().max(50).optional().default(''),
  license_plate: z.string().max(15).nullable().optional(),
  license_plate_state: z.string().max(5).nullable().optional(),
  service_type: z.string().min(1).max(50),
  description: z.string().min(5).max(2000),
  urgency: z.enum(['normal', 'high', 'urgent']),
  preferred_date: z.string().nullable().optional(),
  preferred_time: z.string().max(50).nullable().optional(),
  city: z.string().min(1).max(100),
  state: z.string().min(2).max(50),
  zip_code: z.string().regex(/^\d{5}(-\d{4})?$/, 'Invalid ZIP code format'),
  radius: z.string().max(20).optional().default('15+'),
  preferred_contact_method: z.enum(['email', 'phone', 'either']).optional().default('email'),
  contact_phone: z.string().regex(/^\d{10}$/, 'Phone must be 10 digits').nullable().optional(),
  contact_email: z.string().email().max(255).nullable().optional(),
  contact_title: z.string().max(20).nullable().optional(),
  contact_first_name: z.string().min(1).max(50),
  contact_last_name: z.string().min(1).max(50),
});

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    // Create client with service role to bypass RLS
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const rawBody = await req.json();
    console.log('Received request, validating input...');

    // Validate input
    const parseResult = RepairRequestSchema.safeParse(rawBody);
    
    if (!parseResult.success) {
      const errors = parseResult.error.issues.map(i => `${i.path.join('.')}: ${i.message}`);
      console.error('Validation failed:', errors);
      return new Response(
        JSON.stringify({ error: 'Validation failed', details: errors }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const body = parseResult.data;
    console.log('Input validated successfully');

    const { data, error } = await supabase
      .from('repair_requests')
      .insert({
        user_id: body.user_id || null,
        vehicle_year: body.vehicle_year,
        vehicle_make: body.vehicle_make,
        vehicle_model: body.vehicle_model || '',
        license_plate: body.license_plate || null,
        license_plate_state: body.license_plate_state || null,
        service_type: body.service_type,
        description: body.description,
        urgency: body.urgency,
        preferred_date: body.preferred_date || null,
        preferred_time: body.preferred_time || null,
        city: body.city,
        state: body.state,
        zip_code: body.zip_code,
        radius: body.radius,
        preferred_contact_method: body.preferred_contact_method,
        contact_phone: body.contact_phone || null,
        contact_email: body.contact_email || null,
        contact_title: body.contact_title || null,
        contact_first_name: body.contact_first_name,
        contact_last_name: body.contact_last_name,
      })
      .select()
      .single();

    if (error) {
      console.error('Database error:', error);
      return new Response(
        JSON.stringify({ error: error.message }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Request created successfully:', data.id);

    // Notify subscribed shops (fire and forget)
    notifyShops(supabase, {
      serviceType: body.service_type,
      vehicleInfo: `${body.vehicle_year} ${body.vehicle_make} ${body.vehicle_model || ''}`.trim(),
      city: body.city,
      state: body.state,
      urgency: body.urgency,
    }).catch(err => console.error('Failed to notify shops:', err));

    return new Response(
      JSON.stringify({ data }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    const error = err as Error;
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

async function notifyShops(supabase: any, requestData: {
  serviceType: string;
  vehicleInfo: string;
  city: string;
  state: string;
  urgency: string;
}) {
  const { serviceType, vehicleInfo, city, state, urgency } = requestData;

  // Get all subscribed repair shops
  const { data: shops, error: shopsError } = await supabase
    .from("repair_shops")
    .select("id, shop_name, user_id, email")
    .eq("subscription_status", "active");

  if (shopsError || !shops || shops.length === 0) {
    console.log('No subscribed shops to notify');
    return;
  }

  console.log(`Found ${shops.length} subscribed shops`);

  // Collect emails
  const shopEmails: { email: string; shopName: string }[] = [];
  
  for (const shop of shops) {
    if (shop.email) {
      shopEmails.push({ email: shop.email, shopName: shop.shop_name });
      continue;
    }
    
    const { data: profile } = await supabase
      .from("profiles")
      .select("email")
      .eq("id", shop.user_id)
      .single();

    if (profile?.email) {
      shopEmails.push({ email: profile.email, shopName: shop.shop_name });
    }
  }

  if (shopEmails.length === 0) {
    console.log('No valid emails found');
    return;
  }

  const formatServiceType = (type: string) => {
    return type.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const sanitize = (str: string) => str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .substring(0, 200);

  const appUrl = "https://fiksup.com";

  // Send emails
  const emailPromises = shopEmails.map(({ email, shopName }) => {
    return resend.emails.send({
      from: "FIKSUP™ <notifications@fiksup.com>",
      to: [email],
      subject: `New Repair Request in ${sanitize(city)}, ${sanitize(state)}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h1 style="color: #333;">New Repair Request Available!</h1>
          <p>Hello ${sanitize(shopName)},</p>
          <p>A new repair request has been submitted in your service area:</p>
          
          <div style="background-color: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p><strong>Service Type:</strong> ${formatServiceType(serviceType)}</p>
            <p><strong>Vehicle:</strong> ${sanitize(vehicleInfo)}</p>
            <p><strong>Location:</strong> ${sanitize(city)}, ${sanitize(state)}</p>
            <p><strong>Urgency:</strong> ${sanitize(urgency).charAt(0).toUpperCase() + sanitize(urgency).slice(1)}</p>
          </div>
          
          <a href="${appUrl}/auth?return=/browse" style="display: inline-block; background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 16px 0;">
            View Request
          </a>
        </div>
      `,
    });
  });

  const results = await Promise.allSettled(emailPromises);
  const successCount = results.filter(r => r.status === "fulfilled").length;
  console.log(`Emails sent: ${successCount}/${shopEmails.length}`);
}
