-- Add preferred_time column to repair_requests table
ALTER TABLE public.repair_requests 
ADD COLUMN preferred_time text;