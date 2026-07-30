-- ================================================================
-- Part 2: paywall scaffolding. No prices, no purchases, no gates a
-- user can see. Seams only.
-- ================================================================

-- ---- projects --------------------------------------------------

CREATE TABLE public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  anon_claim_token text NULL,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  project_type text NOT NULL DEFAULT 'general',
  created_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz NULL,
  CONSTRAINT projects_owner_xor_token CHECK (
    (owner_id IS NOT NULL AND anon_claim_token IS NULL)
    OR (owner_id IS NULL AND anon_claim_token IS NOT NULL)
  )
);
CREATE INDEX projects_owner_idx ON public.projects(owner_id) WHERE owner_id IS NOT NULL;
CREATE UNIQUE INDEX projects_anon_token_idx ON public.projects(anon_claim_token) WHERE anon_claim_token IS NOT NULL;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.projects TO authenticated;
GRANT ALL ON public.projects TO service_role;

ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

-- Owner-only. Anonymous rows are unreachable via RLS; they are
-- reached only through the SECURITY DEFINER claim function below.
CREATE POLICY "projects_select_own" ON public.projects
  FOR SELECT TO authenticated USING (auth.uid() = owner_id);
CREATE POLICY "projects_insert_own" ON public.projects
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "projects_update_own" ON public.projects
  FOR UPDATE TO authenticated
  USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "projects_delete_own" ON public.projects
  FOR DELETE TO authenticated USING (auth.uid() = owner_id);

-- Atomic claim. Mirrors the intended plan-claiming path: the caller
-- holds the token, calls this, and the row flips to owned in one write.
CREATE OR REPLACE FUNCTION public.claim_project(p_id uuid, p_token text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_rows int;
BEGIN
  IF v_uid IS NULL OR p_token IS NULL OR length(p_token) < 16 THEN
    RETURN false;
  END IF;
  UPDATE public.projects
     SET owner_id = v_uid,
         anon_claim_token = NULL
   WHERE id = p_id
     AND owner_id IS NULL
     AND anon_claim_token = p_token;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  RETURN v_rows = 1;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_project(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.claim_project(uuid, text) TO authenticated;

-- ---- plans: project link + honesty fields ---------------------

ALTER TABLE public.plans
  ADD COLUMN IF NOT EXISTS project_id uuid NULL REFERENCES public.projects(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS entitlement_snapshot jsonb NULL,
  ADD COLUMN IF NOT EXISTS data_provenance jsonb NULL;

CREATE INDEX IF NOT EXISTS plans_project_idx ON public.plans(project_id) WHERE project_id IS NOT NULL;

-- ---- entitlement_for: the single seam -------------------------
-- Today: returns { verified_allowed = live_mode_flag, refreshes_left = null,
--                 reason = 'live_mode' | 'live_off' }. Later the same call
-- reads an entitlement row instead of a config setting; the caller does
-- not change.
CREATE OR REPLACE FUNCTION public.entitlement_for(p_project uuid, p_user uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_flag text := current_setting('app.live_mode_flag', true);
  v_allowed boolean := (v_flag = 'true');
BEGIN
  -- p_project, p_user reserved for the row-lookup path we do not
  -- ship yet. Reference them so the signature stays stable.
  PERFORM p_project, p_user;
  RETURN jsonb_build_object(
    'verified_allowed', v_allowed,
    'refreshes_left', NULL::int,
    'reason', CASE WHEN v_allowed THEN 'live_mode' ELSE 'live_off' END
  );
END;
$$;

REVOKE ALL ON FUNCTION public.entitlement_for(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.entitlement_for(uuid, uuid) TO service_role;

-- ---- cost_samples ---------------------------------------------

CREATE TABLE public.cost_samples (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id uuid NULL,
  project_id uuid NULL REFERENCES public.projects(id) ON DELETE SET NULL,
  plan_id uuid NULL REFERENCES public.plans(id) ON DELETE SET NULL,
  kit text NULL,
  model text NULL,
  input_tokens integer NOT NULL DEFAULT 0,
  cache_read_tokens integer NOT NULL DEFAULT 0,
  cache_write_tokens integer NOT NULL DEFAULT 0,
  output_tokens integer NOT NULL DEFAULT 0,
  places_lookups integer NOT NULL DEFAULT 0,
  serpapi_lookups integer NOT NULL DEFAULT 0,
  cost_micros bigint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX cost_samples_created_idx ON public.cost_samples(created_at DESC);

GRANT ALL ON public.cost_samples TO service_role;

ALTER TABLE public.cost_samples ENABLE ROW LEVEL SECURITY;
-- Intentionally no policies. Service role writes only. No client select.