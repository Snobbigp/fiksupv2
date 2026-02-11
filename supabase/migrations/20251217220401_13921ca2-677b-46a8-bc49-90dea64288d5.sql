-- Drop the overly permissive policy
DROP POLICY IF EXISTS "Anyone can create requests" ON public.repair_requests;

-- Create a new policy that requires authentication
CREATE POLICY "Authenticated users can create requests" 
ON public.repair_requests 
FOR INSERT 
WITH CHECK (auth.uid() IS NOT NULL);