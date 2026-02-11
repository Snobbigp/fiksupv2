-- Add license plate columns to repair_requests table
ALTER TABLE public.repair_requests 
ADD COLUMN license_plate text,
ADD COLUMN license_plate_state text;