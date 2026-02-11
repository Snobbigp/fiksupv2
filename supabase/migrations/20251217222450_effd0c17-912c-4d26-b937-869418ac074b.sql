-- Fix the security definer view issue by setting security_invoker
ALTER VIEW public.repair_requests_secure SET (security_invoker = on);