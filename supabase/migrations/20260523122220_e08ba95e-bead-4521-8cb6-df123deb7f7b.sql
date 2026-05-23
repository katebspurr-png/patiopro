-- Restrict uploads on feedback-screenshots bucket
UPDATE storage.buckets
SET 
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
  file_size_limit = 5242880
WHERE id = 'feedback-screenshots';

-- Explicit admin-only UPDATE policy on storage.objects for this bucket
CREATE POLICY "Admins can update feedback screenshots"
ON storage.objects
FOR UPDATE
USING (bucket_id = 'feedback-screenshots' AND public.has_role(auth.uid(), 'admin'))
WITH CHECK (bucket_id = 'feedback-screenshots' AND public.has_role(auth.uid(), 'admin'));