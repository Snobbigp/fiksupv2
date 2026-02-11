-- Add account number and assigned account manager to repair_shops
ALTER TABLE public.repair_shops
ADD COLUMN account_number TEXT UNIQUE,
ADD COLUMN assigned_account_manager_id UUID REFERENCES auth.users(id);

-- Create index for faster lookups
CREATE INDEX idx_repair_shops_account_number ON public.repair_shops(account_number);
CREATE INDEX idx_repair_shops_assigned_am ON public.repair_shops(assigned_account_manager_id);

-- Allow account managers to update the new fields
-- (existing policies already allow account managers to update shops)