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

// Rate limiting for verification attempts
const RATE_LIMIT_WINDOW_MS = 900000; // 15 minutes
const MAX_VERIFY_ATTEMPTS = 5;

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { phoneNumber, code } = await req.json();

    if (!phoneNumber || !code) {
      throw new Error('Phone number and code are required');
    }

    // Validate inputs
    const phoneDigits = phoneNumber.replace(/\D/g, '');
    if (phoneDigits.length !== 10) {
      throw new Error('Invalid phone number format');
    }

    const codeDigits = code.replace(/\D/g, '');
    if (codeDigits.length < 4 || codeDigits.length > 6) {
      throw new Error('Invalid verification code format');
    }

    const accountSid = Deno.env.get('TWILIO_ACCOUNT_SID');
    const authToken = Deno.env.get('TWILIO_AUTH_TOKEN');
    const serviceSid = Deno.env.get('TWILIO_VERIFY_SERVICE_SID');

    if (!accountSid || !authToken || !serviceSid) {
      throw new Error('Twilio credentials not configured');
    }

    // Initialize Supabase for rate limiting
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Check verification attempt rate limit
    const windowStart = new Date(Date.now() - RATE_LIMIT_WINDOW_MS).toISOString();
    
    const { count: verifyAttempts } = await supabase
      .from('sms_verify_attempts')
      .select('*', { count: 'exact', head: true })
      .eq('phone_number', phoneDigits)
      .gte('created_at', windowStart);

    if (verifyAttempts && verifyAttempts >= MAX_VERIFY_ATTEMPTS) {
      console.log('Verification rate limit exceeded for:', phoneDigits);
      return new Response(
        JSON.stringify({ error: 'Too many verification attempts. Please request a new code.' }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Log verification attempt
    await supabase.from('sms_verify_attempts').insert({
      phone_number: phoneDigits,
    });

    // Format phone number
    let formattedPhone = phoneDigits;
    if (!formattedPhone.startsWith('1') && formattedPhone.length === 10) {
      formattedPhone = '1' + formattedPhone;
    }
    if (!formattedPhone.startsWith('+')) {
      formattedPhone = '+' + formattedPhone;
    }

    console.log('Verifying code for:', formattedPhone);

    // Verify the code via Twilio Verify
    const response = await fetch(
      `https://verify.twilio.com/v2/Services/${serviceSid}/VerificationCheck`,
      {
        method: 'POST',
        headers: {
          'Authorization': 'Basic ' + btoa(`${accountSid}:${authToken}`),
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          To: formattedPhone,
          Code: codeDigits,
        }),
      }
    );

    const data = await response.json();
    console.log('Twilio verification response:', JSON.stringify(data));

    if (!response.ok) {
      throw new Error(data.message || 'Verification failed');
    }

    const isVerified = data.status === 'approved';

    // Clean up rate limit records on successful verification
    if (isVerified) {
      await supabase.from('sms_verify_attempts').delete().eq('phone_number', phoneDigits);
    }

    return new Response(
      JSON.stringify({ 
        success: isVerified,
        status: data.status,
        message: isVerified ? 'Phone verified successfully' : 'Invalid verification code'
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    console.error('Error verifying SMS code:', error);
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
