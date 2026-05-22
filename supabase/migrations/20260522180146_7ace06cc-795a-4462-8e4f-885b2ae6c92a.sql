
DROP VIEW IF EXISTS public.sun_reports_public;

CREATE POLICY "Public can view anonymous reports"
ON public.sun_reports
FOR SELECT
USING (is_anonymous = true);
