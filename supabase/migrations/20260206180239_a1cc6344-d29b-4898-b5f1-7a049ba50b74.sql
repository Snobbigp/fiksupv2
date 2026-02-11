-- CRITICAL FIX: The current policies expose ALL columns to anonymous users
-- We need to:
-- 1. Remove the overly permissive policy that exposes all columns
-- 2. Keep the authenticated-only policy for full shop details
-- 3. Use a SECURITY DEFINER function to safely expose limited data via the view

-- Drop the problematic policies
DROP POLICY IF EXISTS "Anyone can view basic info of active shops" ON public.repair_shops;
DROP POLICY IF EXISTS "Authenticated users can view active shops" ON public.repair_shops;

-- Recreate the authenticated users policy - they can see full details of active shops
CREATE POLICY "Authenticated users can view active shops"
ON public.repair_shops
FOR SELECT
USING (
  auth.uid() IS NOT NULL
  AND subscription_status = 'active'
  AND (subscription_end IS NULL OR subscription_end > now())
);

-- Drop the view and recreate as SECURITY DEFINER (not INVOKER)
-- This is intentional - the view only exposes safe fields and needs to bypass RLS
DROP VIEW IF EXISTS public.repair_shops_public;

-- Create a security definer FUNCTION instead of a view to safely expose limited data
-- This avoids the security_invoker issue while still protecting sensitive data
CREATE OR REPLACE FUNCTION public.get_active_shops_public()
RETURNS TABLE (
  id uuid,
  shop_name text,
  city text,
  state text,
  services_offered text[]
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    id,
    shop_name,
    city,
    state,
    services_offered
  FROM public.repair_shops
  WHERE subscription_status = 'active' 
    AND (subscription_end IS NULL OR subscription_end > now());
$$;

-- Grant execute permission to anon and authenticated
GRANT EXECUTE ON FUNCTION public.get_active_shops_public() TO anon, authenticated;