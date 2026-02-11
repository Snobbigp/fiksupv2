-- Create job_invoices table
CREATE TABLE public.job_invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES public.repair_requests(id) ON DELETE CASCADE,
  shop_id uuid NOT NULL REFERENCES public.repair_shops(id) ON DELETE CASCADE,
  customer_email text,
  stripe_invoice_id text,
  stripe_payment_link text,
  total_amount integer NOT NULL DEFAULT 0,
  line_items jsonb NOT NULL DEFAULT '[]'::jsonb,
  payment_method text NOT NULL DEFAULT 'card' CHECK (payment_method IN ('card', 'cash', 'financing')),
  payment_status text NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'financing_approved', 'cancelled')),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'paid', 'cancelled')),
  notes text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Create customer_ratings table (shops rate customers)
CREATE TABLE public.customer_ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL,
  shop_id uuid NOT NULL REFERENCES public.repair_shops(id) ON DELETE CASCADE,
  request_id uuid NOT NULL REFERENCES public.repair_requests(id) ON DELETE CASCADE,
  communication integer NOT NULL CHECK (communication >= 1 AND communication <= 5),
  punctuality integer NOT NULL CHECK (punctuality >= 1 AND punctuality <= 5),
  payment_reliability integer NOT NULL CHECK (payment_reliability >= 1 AND payment_reliability <= 5),
  overall integer NOT NULL CHECK (overall >= 1 AND overall <= 5),
  comment text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(shop_id, request_id)
);

-- Add new columns to repair_requests
ALTER TABLE public.repair_requests 
ADD COLUMN IF NOT EXISTS payment_processed_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS vehicle_picked_up_at timestamp with time zone;

-- Enable RLS on new tables
ALTER TABLE public.job_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_ratings ENABLE ROW LEVEL SECURITY;

-- RLS policies for job_invoices

-- Shop owners can view their own invoices
CREATE POLICY "Shop owners can view own invoices"
ON public.job_invoices FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.repair_shops rs 
    WHERE rs.id = job_invoices.shop_id 
    AND rs.user_id = auth.uid()
  )
);

-- Shop owners can create invoices for jobs they accepted
CREATE POLICY "Shop owners can create invoices for accepted jobs"
ON public.job_invoices FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.repair_shops rs 
    JOIN public.repair_requests rr ON rr.accepted_by_shop_id = rs.id
    WHERE rs.user_id = auth.uid()
    AND rs.id = job_invoices.shop_id
    AND rr.id = job_invoices.request_id
  )
);

-- Shop owners can update their own invoices
CREATE POLICY "Shop owners can update own invoices"
ON public.job_invoices FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.repair_shops rs 
    WHERE rs.id = job_invoices.shop_id 
    AND rs.user_id = auth.uid()
  )
);

-- Customers can view invoices for their requests
CREATE POLICY "Customers can view invoices for their requests"
ON public.job_invoices FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.repair_requests rr
    WHERE rr.id = job_invoices.request_id
    AND rr.user_id = auth.uid()
  )
);

-- RLS policies for customer_ratings

-- Shop owners can view their own customer ratings
CREATE POLICY "Shop owners can view own customer ratings"
ON public.customer_ratings FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.repair_shops rs 
    WHERE rs.id = customer_ratings.shop_id 
    AND rs.user_id = auth.uid()
  )
);

-- Shop owners can create customer ratings for completed jobs
CREATE POLICY "Shop owners can create customer ratings"
ON public.customer_ratings FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.repair_shops rs 
    JOIN public.repair_requests rr ON rr.accepted_by_shop_id = rs.id
    WHERE rs.user_id = auth.uid()
    AND rs.id = customer_ratings.shop_id
    AND rr.id = customer_ratings.request_id
    AND rr.status = 'work completed'
  )
);

-- Shop owners can update their own customer ratings
CREATE POLICY "Shop owners can update own customer ratings"
ON public.customer_ratings FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.repair_shops rs 
    WHERE rs.id = customer_ratings.shop_id 
    AND rs.user_id = auth.uid()
  )
);

-- Create trigger for updated_at on job_invoices
CREATE TRIGGER update_job_invoices_updated_at
BEFORE UPDATE ON public.job_invoices
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();