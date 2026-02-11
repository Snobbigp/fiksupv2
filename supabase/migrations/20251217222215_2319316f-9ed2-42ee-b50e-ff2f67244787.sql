-- Drop the existing policy
DROP POLICY IF EXISTS "Subscribed shops can accept requests" ON public.repair_requests;

-- Create updated policy that prevents hijacking accepted requests
CREATE POLICY "Subscribed shops can accept requests" 
ON public.repair_requests 
FOR UPDATE 
USING (
  has_active_subscription(auth.uid())
  AND (
    -- Request is not yet accepted by anyone
    accepted_by_shop_id IS NULL 
    OR 
    -- Or this shop already accepted it (can update their own acceptance)
    accepted_by_shop_id = (SELECT id FROM repair_shops WHERE user_id = auth.uid())
  )
)
WITH CHECK (
  has_active_subscription(auth.uid())
  AND (
    -- Can only set accepted_by_shop_id to their own shop or NULL (release)
    accepted_by_shop_id IS NULL 
    OR 
    accepted_by_shop_id = (SELECT id FROM repair_shops WHERE user_id = auth.uid())
  )
);