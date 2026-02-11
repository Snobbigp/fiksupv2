-- Add cost_value column to shop_ratings table
ALTER TABLE public.shop_ratings 
ADD COLUMN cost_value integer NOT NULL DEFAULT 3;

-- Remove the default after adding (so future inserts require the value)
ALTER TABLE public.shop_ratings 
ALTER COLUMN cost_value DROP DEFAULT;