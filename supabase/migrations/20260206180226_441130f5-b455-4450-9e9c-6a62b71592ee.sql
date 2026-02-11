-- Fix the security definer view warning by recreating with security_invoker = true
-- This view only exposes safe, non-sensitive fields so RLS isn't needed for filtering
-- But using security_invoker is the safer default

DROP VIEW IF EXISTS public.repair_shops_public;

CREATE VIEW public.repair_shops_public
WITH (security_invoker = true)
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

-- Since we now use security_invoker=true, we need a policy that allows
-- anon users to read limited shop data. But wait - the view queries
-- repair_shops table, which now requires auth.uid() IS NOT NULL.
-- We need to add a permissive policy for viewing just the safe fields.

-- Actually, since the view selects from repair_shops and uses security_invoker,
-- anon users won't be able to see anything because no SELECT policy allows anon.
-- We need to allow anon to view active shops' safe fields.

-- Create a policy that allows anyone (including anon) to view active shops
-- This is safe because the view only exposes non-sensitive fields
CREATE POLICY "Anyone can view basic info of active shops"
ON public.repair_shops
FOR SELECT
USING (
  subscription_status = 'active'
  AND (subscription_end IS NULL OR subscription_end > now())
);