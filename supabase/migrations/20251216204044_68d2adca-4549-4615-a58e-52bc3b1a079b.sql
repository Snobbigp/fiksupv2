-- Add radius column to repair_requests table
ALTER TABLE public.repair_requests 
ADD COLUMN radius text NOT NULL DEFAULT '15+';