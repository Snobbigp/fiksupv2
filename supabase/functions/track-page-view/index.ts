import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const getAllowedOrigins = () => {
  return [
    'https://fiksup.com',
    'https://www.fiksup.com',
    'https://fiksup.lovable.app',
    'https://zdpazrgacvpwxdxikchh.lovable.app',
    'http://localhost:5173',
    'http://localhost:3000',
    'http://127.0.0.1:5173',
  ];
};

const getCorsHeaders = (origin: string | null) => {
  const allowedOrigins = getAllowedOrigins();
  const validOrigin = origin && (allowedOrigins.includes(origin) || origin.endsWith('.lovableproject.com') || origin.endsWith('.lovable.app'))
    ? origin 
    : allowedOrigins[0];
    
  return {
    'Access-Control-Allow-Origin': validOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Credentials': 'true',
  };
};

interface GeoData {
  country: string | null;
  countryCode: string | null;
  region: string | null;
  city: string | null;
}

async function getGeoLocation(ip: string): Promise<GeoData> {
  try {
    // Skip localhost IPs
    if (ip === '127.0.0.1' || ip === '::1' || ip.startsWith('192.168.') || ip.startsWith('10.')) {
      return { country: 'Local', countryCode: 'LO', region: null, city: null };
    }
    
    // Use ip-api.com (free, no API key needed, 45 requests/minute)
    const response = await fetch(`http://ip-api.com/json/${ip}?fields=country,countryCode,regionName,city`);
    if (response.ok) {
      const data = await response.json();
      if (data.status !== 'fail') {
        return {
          country: data.country || null,
          countryCode: data.countryCode || null,
          region: data.regionName || null,
          city: data.city || null,
        };
      }
    }
  } catch (error) {
    console.error('Geolocation error:', error);
  }
  return { country: null, countryCode: null, region: null, city: null };
}

Deno.serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { page_path, referrer, user_agent, session_id, user_id } = await req.json();

    // Get client IP from various headers
    const forwardedFor = req.headers.get('x-forwarded-for');
    const realIp = req.headers.get('x-real-ip');
    const cfConnectingIp = req.headers.get('cf-connecting-ip');
    
    const clientIp = cfConnectingIp || (forwardedFor ? forwardedFor.split(',')[0].trim() : null) || realIp || 'unknown';

    // Get geolocation data
    const geo = await getGeoLocation(clientIp);

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { error } = await supabase.from('page_views').insert({
      page_path,
      referrer,
      user_agent,
      session_id,
      user_id,
      ip_address: clientIp,
      country: geo.country,
      country_code: geo.countryCode,
      region: geo.region,
      city: geo.city,
    });

    if (error) {
      console.error('Insert error:', error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error:', error);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
