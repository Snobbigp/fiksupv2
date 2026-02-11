-- Create table for SMS send rate limiting
CREATE TABLE IF NOT EXISTS public.sms_rate_limits (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  phone_number TEXT NOT NULL,
  ip_address TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create index for efficient lookups
CREATE INDEX idx_sms_rate_limits_phone ON public.sms_rate_limits(phone_number, created_at);
CREATE INDEX idx_sms_rate_limits_ip ON public.sms_rate_limits(ip_address, created_at);

-- Create table for SMS verification attempt rate limiting
CREATE TABLE IF NOT EXISTS public.sms_verify_attempts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  phone_number TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create index for efficient lookups
CREATE INDEX idx_sms_verify_attempts_phone ON public.sms_verify_attempts(phone_number, created_at);

-- Enable RLS on rate limit tables (service role only access)
ALTER TABLE public.sms_rate_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sms_verify_attempts ENABLE ROW LEVEL SECURITY;

-- No policies needed - only service role can access these tables from edge functions

-- Auto-cleanup old rate limit records (older than 24 hours)
CREATE OR REPLACE FUNCTION public.cleanup_old_rate_limits()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  DELETE FROM public.sms_rate_limits WHERE created_at < now() - interval '24 hours';
  DELETE FROM public.sms_verify_attempts WHERE created_at < now() - interval '24 hours';
END;
$$;