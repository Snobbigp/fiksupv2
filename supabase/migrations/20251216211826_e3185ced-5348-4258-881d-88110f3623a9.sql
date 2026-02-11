-- Add column to track which shop accepted the request
ALTER TABLE public.repair_requests
ADD COLUMN accepted_by_shop_id uuid REFERENCES public.repair_shops(id);

-- Create index for faster queries
CREATE INDEX idx_repair_requests_accepted_by ON public.repair_requests(accepted_by_shop_id);

-- Allow repair shops with active subscriptions to update request status and acceptance
CREATE POLICY "Subscribed shops can accept requests"
ON public.repair_requests
FOR UPDATE
USING (has_active_subscription(auth.uid()))
WITH CHECK (has_active_subscription(auth.uid()));