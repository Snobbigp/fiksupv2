-- Add preferred contact method and phone fields to repair_requests
ALTER TABLE public.repair_requests
ADD COLUMN preferred_contact_method text DEFAULT 'email',
ADD COLUMN contact_phone text;