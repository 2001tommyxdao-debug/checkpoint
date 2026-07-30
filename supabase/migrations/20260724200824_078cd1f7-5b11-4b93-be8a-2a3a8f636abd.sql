-- Cache: verified places (Google Places snapshots)
CREATE TABLE public.places_cache (
  place_id text PRIMARY KEY,
  name text NOT NULL,
  address text,
  rating numeric,
  user_ratings_total integer,
  price_level integer,
  types text[],
  lat numeric,
  lng numeric,
  raw jsonb,
  checked_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX places_cache_checked_at_idx ON public.places_cache (checked_at);
GRANT ALL ON public.places_cache TO service_role;
ALTER TABLE public.places_cache ENABLE ROW LEVEL SECURITY;

-- Cache: travel searches (SerpAPI/flights/hotels)
CREATE TABLE public.travel_cache (
  cache_key text PRIMARY KEY,
  kind text NOT NULL, -- 'flight' | 'hotel'
  query jsonb NOT NULL,
  payload jsonb NOT NULL,
  checked_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX travel_cache_kind_checked_at_idx ON public.travel_cache (kind, checked_at);
GRANT ALL ON public.travel_cache TO service_role;
ALTER TABLE public.travel_cache ENABLE ROW LEVEL SECURITY;

-- Observability: per-call ledger
CREATE TABLE public.llm_calls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL,
  model text NOT NULL,
  agent text,
  kit text,
  step_id text,
  tokens_in integer NOT NULL DEFAULT 0,
  tokens_out integer NOT NULL DEFAULT 0,
  cache_hit boolean NOT NULL DEFAULT false,
  latency_ms integer NOT NULL DEFAULT 0,
  cost_usd numeric NOT NULL DEFAULT 0,
  ok boolean NOT NULL DEFAULT true,
  error text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX llm_calls_created_at_idx ON public.llm_calls (created_at DESC);
CREATE INDEX llm_calls_model_created_at_idx ON public.llm_calls (model, created_at DESC);
GRANT ALL ON public.llm_calls TO service_role;
ALTER TABLE public.llm_calls ENABLE ROW LEVEL SECURITY;

-- Auto-touch updated_at
CREATE OR REPLACE FUNCTION public.checkpoint_touch_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;
CREATE TRIGGER places_cache_touch BEFORE UPDATE ON public.places_cache
FOR EACH ROW EXECUTE FUNCTION public.checkpoint_touch_updated_at();
CREATE TRIGGER travel_cache_touch BEFORE UPDATE ON public.travel_cache
FOR EACH ROW EXECUTE FUNCTION public.checkpoint_touch_updated_at();