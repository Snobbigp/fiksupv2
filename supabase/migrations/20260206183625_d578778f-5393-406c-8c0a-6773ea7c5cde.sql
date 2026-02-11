-- Create a security definer function for authenticated users to view shop details
-- This returns more fields than the public function but still excludes sensitive data like stripe_customer_id
CREATE OR REPLACE FUNCTION public.get_active_shops_for_customers()
RETURNS TABLE(
  id uuid,
  shop_name text,
  contact_name text,
  address text,
  city text,
  state text,
  zip_code text,
  phone text,
  email text,
  services_offered text[],
  hours_of_operation jsonb
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    id,
    shop_name,
    contact_name,
    address,
    city,
    state,
    zip_code,
    phone,
    email,
    services_offered,
    hours_of_operation
  FROM public.repair_shops
  WHERE subscription_status = 'active' 
    AND (subscription_end IS NULL OR subscription_end > now())
    AND auth.uid() IS NOT NULL;  -- Only for authenticated users
$$;