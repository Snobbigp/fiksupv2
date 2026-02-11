-- Remove Tekmetric columns from repair_shops
ALTER TABLE public.repair_shops DROP COLUMN IF EXISTS tekmetric_api_key;
ALTER TABLE public.repair_shops DROP COLUMN IF EXISTS tekmetric_shop_id;
ALTER TABLE public.repair_shops DROP COLUMN IF EXISTS tekmetric_connected;

-- Remove Tekmetric columns from job_invoices
ALTER TABLE public.job_invoices DROP COLUMN IF EXISTS tekmetric_sync_status;
ALTER TABLE public.job_invoices DROP COLUMN IF EXISTS tekmetric_repair_order_id;
ALTER TABLE public.job_invoices DROP COLUMN IF EXISTS tekmetric_synced_at;