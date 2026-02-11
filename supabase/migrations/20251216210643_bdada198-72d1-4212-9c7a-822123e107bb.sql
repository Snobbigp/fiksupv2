-- Update default status and migrate existing 'pending' status to 'not reviewed'
ALTER TABLE public.repair_requests 
ALTER COLUMN status SET DEFAULT 'not reviewed';

UPDATE public.repair_requests 
SET status = 'not reviewed' 
WHERE status = 'pending' OR status IS NULL;