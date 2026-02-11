-- Add new columns to repair_shops table for profile information
ALTER TABLE public.repair_shops
ADD COLUMN IF NOT EXISTS email text,
ADD COLUMN IF NOT EXISTS services_offered text[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS hours_of_operation jsonb DEFAULT '{}'::jsonb;

-- Add comment for clarity
COMMENT ON COLUMN public.repair_shops.services_offered IS 'Array of services the shop offers';
COMMENT ON COLUMN public.repair_shops.hours_of_operation IS 'JSON object with day keys and hours values';