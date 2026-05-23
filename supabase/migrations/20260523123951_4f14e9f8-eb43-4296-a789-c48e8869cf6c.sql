
ALTER TABLE public.happy_hours
  ADD COLUMN IF NOT EXISTS start_time time,
  ADD COLUMN IF NOT EXISTS end_time time,
  ADD COLUMN IF NOT EXISTS deal text,
  ADD COLUMN IF NOT EXISTS full_details text,
  ADD COLUMN IF NOT EXISTS focus text,
  ADD COLUMN IF NOT EXISTS price text,
  ADD COLUMN IF NOT EXISTS vibe text,
  ADD COLUMN IF NOT EXISTS has_patio boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'confirmed';

ALTER TABLE public.happy_hours
  DROP CONSTRAINT IF EXISTS happy_hours_status_check;
ALTER TABLE public.happy_hours
  ADD CONSTRAINT happy_hours_status_check CHECK (status IN ('confirmed','tbc','draft'));

CREATE INDEX IF NOT EXISTS idx_happy_hours_patio ON public.happy_hours(patio_id);
CREATE INDEX IF NOT EXISTS idx_happy_hours_active_window ON public.happy_hours(start_time, end_time);
CREATE INDEX IF NOT EXISTS idx_happy_hours_status ON public.happy_hours(status);
