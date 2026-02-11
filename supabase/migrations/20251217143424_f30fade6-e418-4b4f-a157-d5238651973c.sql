-- Add policies to prevent users from modifying or deleting their own roles
-- Only service role (backend) should be able to update/delete roles

-- Deny all UPDATE operations on user_roles
CREATE POLICY "Deny role updates"
ON public.user_roles
FOR UPDATE
USING (false)
WITH CHECK (false);

-- Deny all DELETE operations on user_roles  
CREATE POLICY "Deny role deletions"
ON public.user_roles
FOR DELETE
USING (false);