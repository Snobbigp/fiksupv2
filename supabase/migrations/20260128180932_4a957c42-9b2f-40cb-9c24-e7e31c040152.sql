-- Add owner_name (private - only visible to shop owner) and contact_name (public - visible to customers) columns
ALTER TABLE public.repair_shops 
ADD COLUMN owner_name text,
ADD COLUMN contact_name text;