-- Drop and recreate the view with SECURITY INVOKER (explicit) to avoid SECURITY DEFINER warning
DROP VIEW IF EXISTS public.shop_ratings_public;

CREATE VIEW public.shop_ratings_public 
WITH (security_invoker = true)
AS
SELECT 
  id,
  shop_id,
  request_id,
  friendliness,
  honesty,
  work_quality,
  timeliness,
  cost_value,
  comment,
  created_at,
  updated_at
FROM public.shop_ratings;

-- Grant access to the view for anonymous and authenticated users
GRANT SELECT ON public.shop_ratings_public TO anon, authenticated;