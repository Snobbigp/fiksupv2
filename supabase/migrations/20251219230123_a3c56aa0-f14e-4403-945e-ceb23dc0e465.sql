-- Create shop_ratings table for customer reviews
CREATE TABLE public.shop_ratings (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    shop_id UUID NOT NULL REFERENCES public.repair_shops(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    request_id UUID REFERENCES public.repair_requests(id) ON DELETE SET NULL,
    friendliness INTEGER NOT NULL CHECK (friendliness >= 1 AND friendliness <= 5),
    honesty INTEGER NOT NULL CHECK (honesty >= 1 AND honesty <= 5),
    work_quality INTEGER NOT NULL CHECK (work_quality >= 1 AND work_quality <= 5),
    timeliness INTEGER NOT NULL CHECK (timeliness >= 1 AND timeliness <= 5),
    comment TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(shop_id, user_id, request_id)
);

-- Enable RLS
ALTER TABLE public.shop_ratings ENABLE ROW LEVEL SECURITY;

-- Anyone can view ratings (public display)
CREATE POLICY "Anyone can view ratings"
ON public.shop_ratings
FOR SELECT
USING (true);

-- Users can create ratings for shops that completed their requests
CREATE POLICY "Users can create ratings for their completed requests"
ON public.shop_ratings
FOR INSERT
WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
        SELECT 1 FROM repair_requests rr
        WHERE rr.id = request_id
        AND rr.user_id = auth.uid()
        AND rr.accepted_by_shop_id = shop_id
    )
);

-- Users can update their own ratings
CREATE POLICY "Users can update own ratings"
ON public.shop_ratings
FOR UPDATE
USING (auth.uid() = user_id);

-- Users can delete their own ratings
CREATE POLICY "Users can delete own ratings"
ON public.shop_ratings
FOR DELETE
USING (auth.uid() = user_id);

-- Create trigger for updated_at
CREATE TRIGGER update_shop_ratings_updated_at
BEFORE UPDATE ON public.shop_ratings
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();