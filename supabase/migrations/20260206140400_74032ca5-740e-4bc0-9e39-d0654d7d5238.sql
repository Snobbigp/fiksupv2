-- Create RLS policies for account managers to view all shops
CREATE POLICY "Account managers can view all shops"
ON public.repair_shops
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'account_manager'));

-- Create RLS policies for account managers to update all shops
CREATE POLICY "Account managers can update all shops"
ON public.repair_shops
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'account_manager'))
WITH CHECK (public.has_role(auth.uid(), 'account_manager'));

-- Allow account managers to view all profiles
CREATE POLICY "Account managers can view all profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'account_manager'));

-- Allow account managers to view all job invoices
CREATE POLICY "Account managers can view all invoices"
ON public.job_invoices
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'account_manager'));

-- Allow account managers to view all payment transactions
CREATE POLICY "Account managers can view all transactions"
ON public.payment_transactions
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'account_manager'));

-- Allow account managers to view all repair requests
CREATE POLICY "Account managers can view all requests"
ON public.repair_requests
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'account_manager'));

-- Allow account managers to view all shop ratings
CREATE POLICY "Account managers can view all shop ratings"
ON public.shop_ratings
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'account_manager'));

-- Allow account managers to view all customer ratings
CREATE POLICY "Account managers can view all customer ratings"
ON public.customer_ratings
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'account_manager'));