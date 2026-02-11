import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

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

// Rate limiting for login attempts
const RATE_LIMIT_WINDOW_MS = 900000; // 15 minutes
const MAX_LOGIN_ATTEMPTS = 5;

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

    // Initialize Supabase
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    });

    // Check login attempt rate limit
    const windowStart = new Date(Date.now() - RATE_LIMIT_WINDOW_MS).toISOString();
    
    const { count: loginAttempts } = await supabaseAdmin
      .from('sms_verify_attempts')
      .select('*', { count: 'exact', head: true })
      .eq('phone_number', phoneDigits)
      .gte('created_at', windowStart);

    if (loginAttempts && loginAttempts >= MAX_LOGIN_ATTEMPTS) {
      console.log('Login rate limit exceeded for:', phoneDigits);
      return new Response(
        JSON.stringify({ 
          success: false, 
          message: 'Too many login attempts. Please try again later.' 
        }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Log login attempt
    await supabaseAdmin.from('sms_verify_attempts').insert({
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

    console.log('Verifying code for phone login:', formattedPhone);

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

    const verifyData = await response.json();
    console.log('Twilio verification response:', JSON.stringify(verifyData));

    if (!response.ok || verifyData.status !== 'approved') {
      return new Response(
        JSON.stringify({ 
          success: false, 
          message: 'Invalid verification code' 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Code verified - clear rate limit records
    await supabaseAdmin.from('sms_verify_attempts').delete().eq('phone_number', phoneDigits);

    // Find user by phone in profiles
    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('id, email')
      .eq('phone', phoneDigits)
      .single();

    if (profileError || !profile) {
      console.log('No profile found for phone:', phoneDigits);
      return new Response(
        JSON.stringify({ 
          success: false, 
          message: 'No account found with this phone number' 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // SECURITY FIX: Validate that the profile has a valid email
    if (!profile.email) {
      console.log('Profile has no email for phone:', phoneDigits);
      return new Response(
        JSON.stringify({ 
          success: false, 
          message: 'Account is missing email address. Please contact support.' 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Found user:', profile.id, 'with email:', profile.email);

    // Use validated origin from CORS headers to prevent open redirect
    const validatedOrigin = corsHeaders['Access-Control-Allow-Origin'];

    // SECURITY FIX: Use the actual user email from profile instead of placeholder
    const { data: linkData, error: linkError } = await supabaseAdmin.auth.admin.generateLink({
      type: 'magiclink',
      email: profile.email, // Use actual email from profile
      options: {
        redirectTo: `${validatedOrigin}/dashboard`
      }
    });

    if (linkError) {
      console.error('Error generating magic link:', linkError);
      throw linkError;
    }

    return new Response(
      JSON.stringify({ 
        success: true,
        token_hash: linkData.properties.hashed_token,
        verification_url: linkData.properties.action_link,
        message: 'Phone verified successfully'
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    console.error('Error in phone login:', error);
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
