
-- Drop the overly permissive public policy
DROP POLICY IF EXISTS "Anyone can view invitation by token" ON public.account_manager_invitations;
