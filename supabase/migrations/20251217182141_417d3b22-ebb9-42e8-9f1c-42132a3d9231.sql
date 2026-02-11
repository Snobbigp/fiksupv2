-- Drop the restrictive policy and recreate as permissive
DROP POLICY IF EXISTS "Anyone can create requests" ON public.repair_requests;

-- Create a permissive policy that allows anyone to insert
CREATE POLICY "Anyone can create requests" 
ON public.repair_requests 
FOR INSERT 
TO public
WITH CHECK (true);