-- Add Tekmetric integration columns to repair_shops
ALTER TABLE public.repair_shops
ADD COLUMN IF NOT EXISTS tekmetric_shop_id TEXT,
ADD COLUMN IF NOT EXISTS tekmetric_connected BOOLEAN DEFAULT false;

-- Add Tekmetric sync columns to job_invoices
ALTER TABLE public.job_invoices
ADD COLUMN IF NOT EXISTS tekmetric_sync_status TEXT DEFAULT 'not_synced',
ADD COLUMN IF NOT EXISTS tekmetric_repair_order_id TEXT,
ADD COLUMN IF NOT EXISTS tekmetric_synced_at TIMESTAMP WITH TIME ZONE;

-- Add index for faster lookups on sync status
CREATE INDEX IF NOT EXISTS idx_job_invoices_tekmetric_sync_status 
ON public.job_invoices(tekmetric_sync_status) 
WHERE tekmetric_sync_status IS NOT NULL;