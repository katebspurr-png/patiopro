
-- 1) Revoke EXECUTE on internal trigger/helper functions from anon & authenticated
REVOKE EXECUTE ON FUNCTION public.trigger_recalculate_sun_outputs() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.recalculate_sun_outputs_internal(uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.update_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.update_patio_sun_check_rollups() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.calculate_sun_fields() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon, authenticated;

-- 2) Admin-only RPCs: revoke from anon; authenticated can call (admin check inside)
REVOKE EXECUTE ON FUNCTION public.recalculate_sun_outputs(uuid, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.recalculate_all_sun_fields() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.backfill_sun_score_base() FROM PUBLIC, anon;

-- 3) Make feedback-screenshots bucket private + admin-only SELECT
UPDATE storage.buckets SET public = false WHERE id = 'feedback-screenshots';

DROP POLICY IF EXISTS "Anyone can view feedback screenshots" ON storage.objects;

CREATE POLICY "Admins can view feedback screenshots"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'feedback-screenshots'
  AND public.has_role(auth.uid(), 'admin')
);
