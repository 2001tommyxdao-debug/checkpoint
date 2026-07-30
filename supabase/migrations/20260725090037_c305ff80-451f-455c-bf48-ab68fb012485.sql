
CREATE TABLE public.runs (
  id uuid PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  kit_slug text,
  max_step smallint NOT NULL DEFAULT 0,
  decision_count smallint NOT NULL DEFAULT 0,
  tweak_count smallint NOT NULL DEFAULT 0,
  source_code text,
  referrer_host text,
  device_class text,
  is_excluded boolean NOT NULL DEFAULT false,
  would_use_for_real boolean NOT NULL DEFAULT false
);

GRANT ALL ON public.runs TO service_role;

ALTER TABLE public.runs ENABLE ROW LEVEL SECURITY;
-- Intentionally no policies: only service_role writes/reads via the /api/r route.

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS hobbies_prompt_seen boolean NOT NULL DEFAULT false;
