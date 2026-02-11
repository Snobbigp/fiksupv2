-- Add DELETE policy for repair_requests table
CREATE POLICY "Customers can delete own requests" 
ON public.repair_requests 
FOR DELETE 
USING (auth.uid() = user_id);