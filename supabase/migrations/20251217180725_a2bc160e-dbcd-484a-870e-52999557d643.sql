-- Make user_id nullable for anonymous submissions
ALTER TABLE public.repair_requests ALTER COLUMN user_id DROP NOT NULL;

-- Add contact_email column for anonymous users
ALTER TABLE public.repair_requests ADD COLUMN IF NOT EXISTS contact_email text;

-- Create policy for anonymous inserts (no auth required)
CREATE POLICY "Anyone can create requests" 
ON public.repair_requests 
FOR INSERT 
WITH CHECK (true);

-- Drop the old customer-only insert policy
DROP POLICY IF EXISTS "Customers can create requests" ON public.repair_requests;