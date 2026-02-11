-- Add DELETE policy to repair_shops - only shop owners can delete their own shop
CREATE POLICY "Shop owners can delete own shop"
ON public.repair_shops
FOR DELETE
USING (auth.uid() = user_id);