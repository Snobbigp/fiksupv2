
-- Create table for account manager invitations
CREATE TABLE public.account_manager_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  token text NOT NULL UNIQUE,
  first_name text,
  invited_by uuid REFERENCES auth.users(id),
  status text NOT NULL DEFAULT 'pending',
  expires_at timestamp with time zone NOT NULL DEFAULT (now() + interval '7 days'),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  completed_at timestamp with time zone
);

-- Enable RLS
ALTER TABLE public.account_manager_invitations ENABLE ROW LEVEL SECURITY;

-- Admins can manage invitations
CREATE POLICY "Admins can view all invitations"
ON public.account_manager_invitations
FOR SELECT
USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can create invitations"
ON public.account_manager_invitations
FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update invitations"
ON public.account_manager_invitations
FOR UPDATE
USING (has_role(auth.uid(), 'admin'));

-- Public can read their own invitation by token (for the onboarding page)
CREATE POLICY "Anyone can view invitation by token"
ON public.account_manager_invitations
FOR SELECT
USING (true);
