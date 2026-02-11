-- Add RLS policies for admin role to access all data
CREATE POLICY "Admins can view all shops"
  ON public.repair_shops FOR SELECT
  USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update all shops"
  ON public.repair_shops FOR UPDATE
  USING (has_role(auth.uid(), 'admin'))
  WITH CHECK (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can view all profiles"
  ON public.profiles FOR SELECT
  USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can view all invoices"
  ON public.job_invoices FOR SELECT
  USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can view all transactions"
  ON public.payment_transactions FOR SELECT
  USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can view all requests"
  ON public.repair_requests FOR SELECT
  USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can view all user roles"
  ON public.user_roles FOR SELECT
  USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can view all shop ratings"
  ON public.shop_ratings FOR SELECT
  USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can view all customer ratings"
  ON public.customer_ratings FOR SELECT
  USING (has_role(auth.uid(), 'admin'));