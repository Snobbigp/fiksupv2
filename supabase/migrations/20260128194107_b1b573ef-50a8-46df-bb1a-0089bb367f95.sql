-- Drop the restrictive policy and create a permissive one
DROP POLICY IF EXISTS "Anyone can view ratings" ON public.shop_ratings;

-- Create a permissive policy that allows anyone to view ratings
CREATE POLICY "Anyone can view ratings"
ON public.shop_ratings
FOR SELECT
TO public
USING (true);