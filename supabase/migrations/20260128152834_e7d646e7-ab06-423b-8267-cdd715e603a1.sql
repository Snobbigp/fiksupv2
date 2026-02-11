-- Add Tekmetric API key column to repair_shops (stored securely per-shop)
ALTER TABLE public.repair_shops
ADD COLUMN IF NOT EXISTS tekmetric_api_key TEXT;