-- Fix 1 & 2: Remove the overly permissive shop_ratings policy that exposes user_id to public
-- The shop_ratings_public view already exists and excludes user_id for privacy
DROP POLICY IF EXISTS "Anyone can view shop ratings via public view" ON public.shop_ratings;

-- Fix 3: Profiles table already has proper RLS - no anonymous access
-- The existing policies only allow:
-- - Users to view own profile
-- - Admins/Account managers to view all
-- No action needed - verify by checking that there's no public access policy

-- Fix 4: Replace the overly broad "Authenticated users can view active shops" policy
-- with a function that returns only non-sensitive fields for discovery purposes
-- Drop the current permissive policy
DROP POLICY IF EXISTS "Authenticated users can view active shops" ON public.repair_shops;

-- Create a new more restrictive policy that allows authenticated users to view
-- ONLY basic shop info (id, shop_name, city, state, services_offered) for discovery
-- But NOT sensitive fields like stripe_customer_id, email, phone, address, owner_name, contact_name, account_number
-- This is done via RLS + the existing get_active_shops_public() function

-- Create a policy that denies direct table access to authenticated users for discovery
-- They should use the get_active_shops_public() security definer function instead
-- Keep shop owners able to view their own shop with full details

-- Recreate policy: Authenticated users can only see shop id, name, city, state, services for discovery
-- They cannot access sensitive fields like stripe_customer_id, email, phone, etc.
-- For now, we'll restrict the SELECT to only work via the existing security definer function
-- by NOT creating a general authenticated user SELECT policy

-- Note: The get_active_shops_public() function already exists and returns only:
-- id, shop_name, city, state, services_offered
-- This is the secure way for authenticated users to discover shops