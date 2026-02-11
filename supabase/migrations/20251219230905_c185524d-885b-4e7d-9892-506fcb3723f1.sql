-- Allow anyone to view repair shops with active subscriptions (for Partner Shops page)
CREATE POLICY "Anyone can view shops with active subscription"
ON public.repair_shops
FOR SELECT
USING (
  subscription_status = 'active' 
  AND (subscription_end IS NULL OR subscription_end > now())
);