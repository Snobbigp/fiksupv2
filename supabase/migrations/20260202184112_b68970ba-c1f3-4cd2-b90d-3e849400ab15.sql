-- Update the get_request_contact_info function to allow contact info when status is 'under review'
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
      -- Shop can see contact info if they've accepted this request
      EXISTS (
        SELECT 1 FROM repair_shops rs 
        WHERE rs.user_id = auth.uid() 
        AND rr.accepted_by_shop_id = rs.id
      )
      OR
      -- Shop can see contact info if status is 'under review' and they are the reviewing shop
      (
        rr.status = 'under review'
        AND EXISTS (
          SELECT 1 FROM repair_shops rs 
          WHERE rs.user_id = auth.uid()
          AND rs.subscription_status = 'active'
        )
      )
    );
END;
$function$;

-- Update the repair_requests_secure view to show contact info for 'under review' status
DROP VIEW IF EXISTS public.repair_requests_secure;

CREATE VIEW public.repair_requests_secure
WITH (security_invoker=on) AS
SELECT 
  id,
  user_id,
  vehicle_year,
  vehicle_make,
  vehicle_model,
  service_type,
  description,
  urgency,
  preferred_date,
  preferred_time,
  city,
  state,
  zip_code,
  status,
  radius,
  license_plate,
  license_plate_state,
  preferred_contact_method,
  accepted_by_shop_id,
  created_at,
  updated_at,
  -- Only show contact info if user owns the request, shop accepted it, or status is 'under review'
  CASE 
    WHEN user_id = auth.uid() THEN contact_email
    WHEN accepted_by_shop_id IN (SELECT rs.id FROM repair_shops rs WHERE rs.user_id = auth.uid()) THEN contact_email
    WHEN status = 'under review' AND EXISTS (SELECT 1 FROM repair_shops rs WHERE rs.user_id = auth.uid() AND rs.subscription_status = 'active') THEN contact_email
    ELSE NULL 
  END as contact_email,
  CASE 
    WHEN user_id = auth.uid() THEN contact_phone
    WHEN accepted_by_shop_id IN (SELECT rs.id FROM repair_shops rs WHERE rs.user_id = auth.uid()) THEN contact_phone
    WHEN status = 'under review' AND EXISTS (SELECT 1 FROM repair_shops rs WHERE rs.user_id = auth.uid() AND rs.subscription_status = 'active') THEN contact_phone
    ELSE NULL 
  END as contact_phone,
  CASE 
    WHEN user_id = auth.uid() THEN contact_title
    WHEN accepted_by_shop_id IN (SELECT rs.id FROM repair_shops rs WHERE rs.user_id = auth.uid()) THEN contact_title
    WHEN status = 'under review' AND EXISTS (SELECT 1 FROM repair_shops rs WHERE rs.user_id = auth.uid() AND rs.subscription_status = 'active') THEN contact_title
    ELSE NULL 
  END as contact_title,
  CASE 
    WHEN user_id = auth.uid() THEN contact_first_name
    WHEN accepted_by_shop_id IN (SELECT rs.id FROM repair_shops rs WHERE rs.user_id = auth.uid()) THEN contact_first_name
    WHEN status = 'under review' AND EXISTS (SELECT 1 FROM repair_shops rs WHERE rs.user_id = auth.uid() AND rs.subscription_status = 'active') THEN contact_first_name
    ELSE NULL 
  END as contact_first_name,
  CASE 
    WHEN user_id = auth.uid() THEN contact_last_name
    WHEN accepted_by_shop_id IN (SELECT rs.id FROM repair_shops rs WHERE rs.user_id = auth.uid()) THEN contact_last_name
    WHEN status = 'under review' AND EXISTS (SELECT 1 FROM repair_shops rs WHERE rs.user_id = auth.uid() AND rs.subscription_status = 'active') THEN contact_last_name
    ELSE NULL 
  END as contact_last_name
FROM repair_requests;