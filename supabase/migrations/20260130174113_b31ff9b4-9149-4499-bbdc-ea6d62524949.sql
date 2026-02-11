-- Create a public view for shop ratings that excludes user_id to protect customer privacy
CREATE OR REPLACE VIEW public.shop_ratings_public AS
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
  -- Intentionally excluding user_id to protect customer privacy
FROM public.shop_ratings;

-- Grant access to the view for anonymous and authenticated users
GRANT SELECT ON public.shop_ratings_public TO anon, authenticated;

-- Update the RLS policy on shop_ratings to restrict public access
-- Drop the overly permissive "Anyone can view ratings" policy
DROP POLICY IF EXISTS "Anyone can view ratings" ON public.shop_ratings;

-- Create a new policy that only allows users to view their own ratings or shop owners to view ratings for their shop
CREATE POLICY "Users can view own ratings"
ON public.shop_ratings
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Shop owners can view ratings for their shop"
ON public.shop_ratings
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM repair_shops rs
    WHERE rs.id = shop_ratings.shop_id
    AND rs.user_id = auth.uid()
  )
);