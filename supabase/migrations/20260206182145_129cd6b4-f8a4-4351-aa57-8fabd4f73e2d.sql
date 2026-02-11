-- Add geographic columns to page_views
ALTER TABLE public.page_views
ADD COLUMN country text,
ADD COLUMN country_code text,
ADD COLUMN region text,
ADD COLUMN city text,
ADD COLUMN ip_address text;

-- Create index for geographic queries
CREATE INDEX idx_page_views_country ON public.page_views(country);
CREATE INDEX idx_page_views_city ON public.page_views(city);