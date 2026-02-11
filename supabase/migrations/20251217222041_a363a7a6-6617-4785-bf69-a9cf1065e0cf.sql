-- Update the get_request_contact_info function to only return contact info 
-- for requests that the shop has accepted (or the user's own requests)
CREATE OR REPLACE FUNCTION public.get_request_contact_info(request_id uuid)
RETURNS TABLE(email text, full_name text, phone text)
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
    AND (
      -- User can see their own request's contact info
      rr.user_id = auth.uid()
      OR
      -- Shop can only see contact info if they've accepted this request
      EXISTS (
        SELECT 1 FROM repair_shops rs 
        WHERE rs.user_id = auth.uid() 
        AND rr.accepted_by_shop_id = rs.id
      )
    );
$$;