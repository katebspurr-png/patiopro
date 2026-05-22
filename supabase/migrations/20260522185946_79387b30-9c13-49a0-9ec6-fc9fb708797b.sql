
CREATE TABLE IF NOT EXISTS public.saved_lists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  name text NOT NULL,
  accent_color text NOT NULL DEFAULT 'acid' CHECK (accent_color IN ('acid','mixed','sky')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.saved_lists ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own lists" ON public.saved_lists
  FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Users insert own lists" ON public.saved_lists
  FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users update own lists" ON public.saved_lists
  FOR UPDATE USING (user_id = auth.uid());
CREATE POLICY "Users delete own lists" ON public.saved_lists
  FOR DELETE USING (user_id = auth.uid());

CREATE TRIGGER saved_lists_updated_at
  BEFORE UPDATE ON public.saved_lists
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TABLE IF NOT EXISTS public.saved_list_patios (
  list_id uuid NOT NULL REFERENCES public.saved_lists(id) ON DELETE CASCADE,
  patio_id uuid NOT NULL REFERENCES public.patios(id) ON DELETE CASCADE,
  added_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (list_id, patio_id)
);

CREATE INDEX IF NOT EXISTS saved_list_patios_patio_idx ON public.saved_list_patios(patio_id);

ALTER TABLE public.saved_list_patios ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own list items" ON public.saved_list_patios
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.saved_lists l WHERE l.id = list_id AND l.user_id = auth.uid())
  );
CREATE POLICY "Users insert own list items" ON public.saved_list_patios
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.saved_lists l WHERE l.id = list_id AND l.user_id = auth.uid())
  );
CREATE POLICY "Users delete own list items" ON public.saved_list_patios
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM public.saved_lists l WHERE l.id = list_id AND l.user_id = auth.uid())
  );
