-- Feedback table
CREATE TABLE public.feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  type text NOT NULL CHECK (type IN ('bug','idea','confusion','love')),
  screen text,
  note text NOT NULL CHECK (char_length(note) BETWEEN 1 AND 2000),
  screenshot_url text,
  email text CHECK (email IS NULL OR char_length(email) <= 320),
  user_agent text,
  app_version text,
  current_route text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX feedback_created_at_idx ON public.feedback (created_at DESC);
CREATE INDEX feedback_type_idx ON public.feedback (type);

ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;

-- Anyone (including anon) can submit feedback
CREATE POLICY "Anyone can submit feedback"
ON public.feedback
FOR INSERT
WITH CHECK (
  -- Either anonymous or matches the authenticated user
  (user_id IS NULL) OR (user_id = auth.uid())
);

-- Users can see their own; admins see all
CREATE POLICY "Users can view own feedback"
ON public.feedback
FOR SELECT
USING (user_id = auth.uid());

CREATE POLICY "Admins can view all feedback"
ON public.feedback
FOR SELECT
USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can manage feedback"
ON public.feedback
FOR ALL
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- Storage bucket for screenshots (public for easy admin viewing)
INSERT INTO storage.buckets (id, name, public)
VALUES ('feedback-screenshots', 'feedback-screenshots', true);

-- Anyone can upload to feedback-screenshots
CREATE POLICY "Anyone can upload feedback screenshots"
ON storage.objects
FOR INSERT
WITH CHECK (bucket_id = 'feedback-screenshots');

CREATE POLICY "Anyone can view feedback screenshots"
ON storage.objects
FOR SELECT
USING (bucket_id = 'feedback-screenshots');

CREATE POLICY "Admins can delete feedback screenshots"
ON storage.objects
FOR DELETE
USING (
  bucket_id = 'feedback-screenshots'
  AND public.has_role(auth.uid(), 'admin'::app_role)
);
