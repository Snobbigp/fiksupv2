-- Create a secure view that masks contact info for non-accepting shops
CREATE OR REPLACE VIEW public.repair_requests_secure AS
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
  city,
  state,
  zip_code,
  status,
  radius,
  preferred_time,
  license_plate,
  license_plate_state,
  preferred_contact_method,
  accepted_by_shop_id,
  created_at,
  updated_at,
  -- Only show contact info if: user owns the request OR shop has accepted the request
  CASE 
    WHEN user_id = auth.uid() THEN contact_email
    WHEN accepted_by_shop_id IN (SELECT id FROM repair_shops WHERE user_id = auth.uid()) THEN contact_email
    ELSE NULL
  END as contact_email,
  CASE 
    WHEN user_id = auth.uid() THEN contact_phone
    WHEN accepted_by_shop_id IN (SELECT id FROM repair_shops WHERE user_id = auth.uid()) THEN contact_phone
    ELSE NULL
  END as contact_phone,
  CASE 
    WHEN user_id = auth.uid() THEN contact_title
    WHEN accepted_by_shop_id IN (SELECT id FROM repair_shops WHERE user_id = auth.uid()) THEN contact_title
    ELSE NULL
  END as contact_title,
  CASE 
    WHEN user_id = auth.uid() THEN contact_first_name
    WHEN accepted_by_shop_id IN (SELECT id FROM repair_shops WHERE user_id = auth.uid()) THEN contact_first_name
    ELSE NULL
  END as contact_first_name,
  CASE 
    WHEN user_id = auth.uid() THEN contact_last_name
    WHEN accepted_by_shop_id IN (SELECT id FROM repair_shops WHERE user_id = auth.uid()) THEN contact_last_name
    ELSE NULL
  END as contact_last_name
FROM repair_requests;

-- Grant access to the view
GRANT SELECT ON public.repair_requests_secure TO authenticated;