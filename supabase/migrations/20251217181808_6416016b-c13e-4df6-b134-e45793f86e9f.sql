-- Add contact name fields to repair_requests
ALTER TABLE public.repair_requests 
ADD COLUMN contact_title text,
ADD COLUMN contact_first_name text,
ADD COLUMN contact_last_name text;