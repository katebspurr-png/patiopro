
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT CASE
    WHEN _user_id IS NULL THEN false
    ELSE EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = _user_id AND role = _role
    )
  END
$$;

DROP POLICY IF EXISTS "Anyone can view sun checks" ON public.sun_checks;
DROP POLICY IF EXISTS "Anyone can add sun checks" ON public.sun_checks;

CREATE POLICY "Anyone can add sun checks"
ON public.sun_checks
FOR INSERT
WITH CHECK (user_id IS NULL OR user_id = auth.uid());

CREATE POLICY "Users can view own sun checks"
ON public.sun_checks
FOR SELECT
USING (user_id IS NOT NULL AND user_id = auth.uid());

DROP POLICY IF EXISTS "Anyone can view sun reports" ON public.sun_reports;
DROP POLICY IF EXISTS "Anyone can add sun reports" ON public.sun_reports;

CREATE POLICY "Anyone can add sun reports"
ON public.sun_reports
FOR INSERT
WITH CHECK (user_id IS NULL OR user_id = auth.uid());

CREATE POLICY "Users can view own reports"
ON public.sun_reports
FOR SELECT
USING (user_id IS NOT NULL AND user_id = auth.uid());

CREATE OR REPLACE VIEW public.sun_reports_public
WITH (security_invoker = false) AS
SELECT
  id,
  patio_id,
  status,
  wind,
  busy,
  reported_at,
  created_at,
  is_anonymous,
  CASE WHEN is_anonymous THEN NULL ELSE photo_url END AS photo_url
FROM public.sun_reports;

GRANT SELECT ON public.sun_reports_public TO anon, authenticated;

REVOKE ALL ON FUNCTION public.backfill_sun_score_base() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.recalculate_all_sun_fields() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.recalculate_sun_outputs(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.recalculate_sun_outputs_internal(uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.update_patio_sun_check_rollups() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.trigger_recalculate_sun_outputs() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.backfill_sun_score_base() TO authenticated;
GRANT EXECUTE ON FUNCTION public.recalculate_all_sun_fields() TO authenticated;
GRANT EXECUTE ON FUNCTION public.recalculate_sun_outputs(uuid, text) TO authenticated;
