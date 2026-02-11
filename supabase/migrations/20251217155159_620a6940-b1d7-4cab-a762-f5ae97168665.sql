-- Create a security definer function to get customer contact info for repair requests
-- This allows subscribed repair shops to see customer contact details

CREATE OR REPLACE FUNCTION public.get_request_contact_info(request_id uuid)
RETURNS TABLE (
  email text,
  full_name text,
  phone text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    p.email,
    p.full_name,
    p.phone
  FROM repair_requests rr
  JOIN profiles p ON p.id = rr.user_id
  WHERE rr.id = request_id
    AND has_active_subscription(auth.uid())
$$;