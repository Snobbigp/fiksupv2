-- Fix 1: Replace the overly permissive public policy on repair_shops
-- The current policy "Anyone can view shops with active subscription" exposes sensitive data
-- We need to create a public view that only exposes safe fields, and restrict the base table

-- Drop the permissive public policy
DROP POLICY IF EXISTS "Anyone can view shops with active subscription" ON public.repair_shops;

-- Create a new policy that allows authenticated users to view shops with active subscriptions
-- This protects sensitive contact info from anonymous access
CREATE POLICY "Authenticated users can view active shops"
ON public.repair_shops
FOR SELECT
USING (
  auth.uid() IS NOT NULL
  AND subscription_status = 'active'
  AND (subscription_end IS NULL OR subscription_end > now())
);

-- Create a limited public view for anonymous users with only safe fields
CREATE OR REPLACE VIEW public.repair_shops_public
WITH (security_invoker = false)
AS
SELECT 
  id,
  shop_name,
  city,
  state,
  services_offered,
  subscription_status,
  subscription_end
FROM public.repair_shops
WHERE subscription_status = 'active' 
  AND (subscription_end IS NULL OR subscription_end > now());

-- Grant access to the public view
GRANT SELECT ON public.repair_shops_public TO anon, authenticated;

-- Fix 2: Add RLS policy to shop_ratings to allow public viewing of ratings
-- The shop_ratings_public view uses security_invoker=true, so we need a policy
-- that allows public access to ratings (this is intentional per the feature design)
CREATE POLICY "Anyone can view shop ratings via public view"
ON public.shop_ratings
FOR SELECT
USING (true);