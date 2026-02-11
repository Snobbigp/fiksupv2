-- Fix get_request_contact_info function to prevent PII exposure during 'under review' status
-- Remove the condition that allows any subscribed shop to see contact info for 'under review' requests

CREATE OR REPLACE FUNCTION public.get_request_contact_info(request_id uuid)
 RETURNS TABLE(email text, full_name text, phone text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  RETURN QUERY
  SELECT 
    COALESCE(rr.contact_email, p.email) as email,
    COALESCE(
      NULLIF(TRIM(CONCAT(rr.contact_first_name, ' ', rr.contact_last_name)), ''),
      p.full_name
    ) as full_name,
    COALESCE(rr.contact_phone, p.phone) as phone
  FROM repair_requests rr
  LEFT JOIN profiles p ON p.id = rr.user_id
  WHERE rr.id = request_id
    AND (
      -- User can see their own request's contact info
      rr.user_id = auth.uid()
      OR
      -- Shop can ONLY see contact info if they've accepted this request
      EXISTS (
        SELECT 1 FROM repair_shops rs 
        WHERE rs.user_id = auth.uid() 
        AND rr.accepted_by_shop_id = rs.id
      )
    );
END;
$function$;