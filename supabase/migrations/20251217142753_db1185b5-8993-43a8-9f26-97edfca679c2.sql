-- Fix sms_rate_limits: should only be accessible by backend services (service role)
-- Drop any existing policies first
DROP POLICY IF EXISTS "Service role only" ON public.sms_rate_limits;

-- Create restrictive policy - no public access, only service role can access
CREATE POLICY "Service role only" 
ON public.sms_rate_limits 
FOR ALL 
USING (false);

-- Fix sms_verify_attempts: should only be accessible by backend services
DROP POLICY IF EXISTS "Service role only" ON public.sms_verify_attempts;

CREATE POLICY "Service role only" 
ON public.sms_verify_attempts 
FOR ALL 
USING (false);