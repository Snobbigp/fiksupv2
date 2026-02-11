
-- Create table for account manager onboarding records
CREATE TABLE public.account_manager_onboarding (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  first_name text NOT NULL,
  last_name text NOT NULL,
  email text NOT NULL,
  phone text,
  address text,
  city text,
  state text,
  zip_code text,
  privacy_agreement_signed boolean NOT NULL DEFAULT false,
  privacy_agreement_signed_at timestamp with time zone,
  privacy_agreement_document_url text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id)
);

-- Enable RLS
ALTER TABLE public.account_manager_onboarding ENABLE ROW LEVEL SECURITY;

-- Only admins can manage account manager onboarding
CREATE POLICY "Admins can view all onboarding records"
ON public.account_manager_onboarding
FOR SELECT
USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can create onboarding records"
ON public.account_manager_onboarding
FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update onboarding records"
ON public.account_manager_onboarding
FOR UPDATE
USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete onboarding records"
ON public.account_manager_onboarding
FOR DELETE
USING (has_role(auth.uid(), 'admin'));

-- Create trigger for updated_at
CREATE TRIGGER update_account_manager_onboarding_updated_at
BEFORE UPDATE ON public.account_manager_onboarding
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create storage bucket for privacy agreements
INSERT INTO storage.buckets (id, name, public) VALUES ('privacy-agreements', 'privacy-agreements', false);

-- Storage policies - only admins can access
CREATE POLICY "Admins can upload privacy agreements"
ON storage.objects
FOR INSERT
WITH CHECK (bucket_id = 'privacy-agreements' AND has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can view privacy agreements"
ON storage.objects
FOR SELECT
USING (bucket_id = 'privacy-agreements' AND has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete privacy agreements"
ON storage.objects
FOR DELETE
USING (bucket_id = 'privacy-agreements' AND has_role(auth.uid(), 'admin'));
