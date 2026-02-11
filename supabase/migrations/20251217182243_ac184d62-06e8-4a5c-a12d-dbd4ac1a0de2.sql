-- Drop and recreate with explicit anon role
DROP POLICY IF EXISTS "Anyone can create requests" ON public.repair_requests;

-- Create policy that explicitly allows anon and authenticated roles
CREATE POLICY "Anyone can create requests" 
ON public.repair_requests 
FOR INSERT 
TO anon, authenticated
WITH CHECK (true);