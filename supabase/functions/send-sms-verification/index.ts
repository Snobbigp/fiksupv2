import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Dynamic CORS based on allowed origins
const getAllowedOrigins = () => [
  'https://zdpazrgacvpwxdxikchh.lovable.app',
  'http://localhost:5173',
  'http://localhost:3000',
];

const isAllowedOrigin = (origin: string | null): boolean => {
  if (!origin) return false;
  const allowedOrigins = getAllowedOrigins();
  if (allowedOrigins.includes(origin)) return true;
  // Allow Lovable preview URLs
  if (origin.endsWith('.lovableproject.com')) return true;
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

// Rate limiting configuration
const RATE_LIMIT_WINDOW_MS = 3600000; // 1 hour
const MAX_ATTEMPTS_PER_PHONE = 3;
const MAX_ATTEMPTS_PER_IP = 10;

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { phoneNumber } = await req.json();

    if (!phoneNumber) {
      throw new Error('Phone number is required');
    }

    // Validate phone number format
    const phoneDigits = phoneNumber.replace(/\D/g, '');
    if (phoneDigits.length !== 10) {
      throw new Error('Invalid phone number format. Must be 10 digits.');
    }

    const accountSid = Deno.env.get('TWILIO_ACCOUNT_SID');
    const authToken = Deno.env.get('TWILIO_AUTH_TOKEN');
    const serviceSid = Deno.env.get('TWILIO_VERIFY_SERVICE_SID');

    if (!accountSid || !authToken || !serviceSid) {
      throw new Error('Twilio credentials not configured');
    }

    // Initialize Supabase client for rate limiting
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Check rate limit by phone number
    const windowStart = new Date(Date.now() - RATE_LIMIT_WINDOW_MS).toISOString();
    
    const { count: phoneAttempts, error: countError } = await supabase
      .from('sms_rate_limits')
      .select('*', { count: 'exact', head: true })
      .eq('phone_number', phoneDigits)
      .gte('created_at', windowStart);

    if (countError) {
      console.error('Rate limit check error:', countError);
    } else if (phoneAttempts && phoneAttempts >= MAX_ATTEMPTS_PER_PHONE) {
      console.log('Rate limit exceeded for phone:', phoneDigits);
      return new Response(
        JSON.stringify({ error: 'Too many verification attempts. Please try again in 1 hour.' }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get client IP for additional rate limiting
    const clientIP = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 
                     req.headers.get('cf-connecting-ip') || 
                     'unknown';

    if (clientIP !== 'unknown') {
      const { count: ipAttempts } = await supabase
        .from('sms_rate_limits')
        .select('*', { count: 'exact', head: true })
        .eq('ip_address', clientIP)
        .gte('created_at', windowStart);

      if (ipAttempts && ipAttempts >= MAX_ATTEMPTS_PER_IP) {
        console.log('Rate limit exceeded for IP:', clientIP);
        return new Response(
          JSON.stringify({ error: 'Too many requests from this location. Please try again later.' }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // Log this attempt for rate limiting
    await supabase.from('sms_rate_limits').insert({
      phone_number: phoneDigits,
      ip_address: clientIP,
    });

    // Format phone number (ensure it has country code)
    let formattedPhone = phoneDigits;
    if (!formattedPhone.startsWith('1') && formattedPhone.length === 10) {
      formattedPhone = '1' + formattedPhone;
    }
    if (!formattedPhone.startsWith('+')) {
      formattedPhone = '+' + formattedPhone;
    }

    console.log('Sending verification to:', formattedPhone);

    // Send verification code via Twilio Verify
    const response = await fetch(
      `https://verify.twilio.com/v2/Services/${serviceSid}/Verifications`,
      {
        method: 'POST',
        headers: {
          'Authorization': 'Basic ' + btoa(`${accountSid}:${authToken}`),
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          To: formattedPhone,
          Channel: 'sms',
        }),
      }
    );

    const data = await response.json();
    console.log('Twilio response status:', response.status);
    console.log('Twilio response:', JSON.stringify(data));

    if (!response.ok) {
      // Provide more specific error messages based on Twilio error codes
      let errorMessage = data.message || 'Failed to send verification code';
      
      if (data.code === 60200) {
        console.error('Twilio 60200 error - possible causes: invalid Service SID, SMS channel not enabled, or phone number format issue');
        errorMessage = 'SMS verification service is not properly configured. Please contact support.';
      } else if (data.code === 60203) {
        errorMessage = 'Maximum verification attempts reached. Please try again later.';
      } else if (data.code === 60212) {
        errorMessage = 'Too many verification attempts. Please wait before trying again.';
      }
      
      return new Response(
        JSON.stringify({ error: errorMessage, code: data.code }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        status: data.status,
        message: 'Verification code sent successfully' 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    console.error('Error sending SMS verification:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: message }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
