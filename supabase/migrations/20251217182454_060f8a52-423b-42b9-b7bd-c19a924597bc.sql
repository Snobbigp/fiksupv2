-- Grant INSERT permission to anon role on repair_requests
GRANT INSERT ON public.repair_requests TO anon;

-- Also grant SELECT for the returning data
GRANT SELECT ON public.repair_requests TO anon;