-- Grant usage on schema
GRANT USAGE ON SCHEMA public TO anon;

-- Grant all necessary permissions on the table
GRANT SELECT, INSERT ON public.repair_requests TO anon;

-- Grant usage on sequences if any
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO anon;