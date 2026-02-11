-- Add new columns to job_invoices for enhanced payment tracking
ALTER TABLE public.job_invoices 
ADD COLUMN IF NOT EXISTS ach_status text DEFAULT NULL,
ADD COLUMN IF NOT EXISTS financing_status text DEFAULT NULL,
ADD COLUMN IF NOT EXISTS payment_completed_at timestamp with time zone DEFAULT NULL,
ADD COLUMN IF NOT EXISTS transaction_fee_cents integer DEFAULT 0;

-- Create payment_transactions table to track individual payment attempts
CREATE TABLE public.payment_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id uuid REFERENCES public.job_invoices(id) ON DELETE CASCADE NOT NULL,
  shop_id uuid REFERENCES public.repair_shops(id) ON DELETE CASCADE NOT NULL,
  payment_method text NOT NULL CHECK (payment_method IN ('card', 'ach', 'cash', 'financing')),
  amount_cents integer NOT NULL DEFAULT 0,
  fee_cents integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'succeeded', 'failed', 'refunded', 'cancelled')),
  stripe_payment_intent_id text,
  stripe_charge_id text,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Create shop_payment_settings table for merchant preferences
CREATE TABLE public.shop_payment_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id uuid REFERENCES public.repair_shops(id) ON DELETE CASCADE NOT NULL UNIQUE,
  ach_enabled boolean NOT NULL DEFAULT false,
  financing_enabled boolean NOT NULL DEFAULT false,
  card_enabled boolean NOT NULL DEFAULT true,
  cash_enabled boolean NOT NULL DEFAULT true,
  preferred_method text DEFAULT 'card' CHECK (preferred_method IN ('card', 'ach', 'cash', 'financing')),
  stripe_connect_account_id text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS on new tables
ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_payment_settings ENABLE ROW LEVEL SECURITY;

-- RLS policies for payment_transactions
CREATE POLICY "Shop owners can view own payment transactions"
ON public.payment_transactions
FOR SELECT
USING (EXISTS (
  SELECT 1 FROM repair_shops rs
  WHERE rs.id = payment_transactions.shop_id AND rs.user_id = auth.uid()
));

CREATE POLICY "Shop owners can insert payment transactions"
ON public.payment_transactions
FOR INSERT
WITH CHECK (EXISTS (
  SELECT 1 FROM repair_shops rs
  WHERE rs.id = payment_transactions.shop_id AND rs.user_id = auth.uid()
));

CREATE POLICY "Shop owners can update own payment transactions"
ON public.payment_transactions
FOR UPDATE
USING (EXISTS (
  SELECT 1 FROM repair_shops rs
  WHERE rs.id = payment_transactions.shop_id AND rs.user_id = auth.uid()
));

CREATE POLICY "Customers can view transactions for their invoices"
ON public.payment_transactions
FOR SELECT
USING (EXISTS (
  SELECT 1 FROM job_invoices ji
  JOIN repair_requests rr ON rr.id = ji.request_id
  WHERE ji.id = payment_transactions.invoice_id AND rr.user_id = auth.uid()
));

-- RLS policies for shop_payment_settings
CREATE POLICY "Shop owners can view own payment settings"
ON public.shop_payment_settings
FOR SELECT
USING (EXISTS (
  SELECT 1 FROM repair_shops rs
  WHERE rs.id = shop_payment_settings.shop_id AND rs.user_id = auth.uid()
));

CREATE POLICY "Shop owners can insert own payment settings"
ON public.shop_payment_settings
FOR INSERT
WITH CHECK (EXISTS (
  SELECT 1 FROM repair_shops rs
  WHERE rs.id = shop_payment_settings.shop_id AND rs.user_id = auth.uid()
));

CREATE POLICY "Shop owners can update own payment settings"
ON public.shop_payment_settings
FOR UPDATE
USING (EXISTS (
  SELECT 1 FROM repair_shops rs
  WHERE rs.id = shop_payment_settings.shop_id AND rs.user_id = auth.uid()
));

-- Create triggers for updated_at
CREATE TRIGGER update_payment_transactions_updated_at
BEFORE UPDATE ON public.payment_transactions
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_shop_payment_settings_updated_at
BEFORE UPDATE ON public.shop_payment_settings
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create index for faster lookups
CREATE INDEX idx_payment_transactions_invoice_id ON public.payment_transactions(invoice_id);
CREATE INDEX idx_payment_transactions_shop_id ON public.payment_transactions(shop_id);
CREATE INDEX idx_payment_transactions_status ON public.payment_transactions(status);
CREATE INDEX idx_payment_transactions_created_at ON public.payment_transactions(created_at DESC);