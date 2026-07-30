-- profiles
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text,
  hobbies text[] NOT NULL DEFAULT '{}',
  onboarded boolean NOT NULL DEFAULT false,
  agent_prefs jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT profiles_hobbies_max_three CHECK (array_length(hobbies, 1) IS NULL OR array_length(hobbies, 1) <= 3)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_select_own" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "profiles_insert_own" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_delete_own" ON public.profiles FOR DELETE TO authenticated USING (auth.uid() = id);

-- custom_kits
CREATE TABLE public.custom_kits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 24),
  steps jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX custom_kits_user_id_idx ON public.custom_kits(user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.custom_kits TO authenticated;
GRANT ALL ON public.custom_kits TO service_role;

ALTER TABLE public.custom_kits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "custom_kits_select_own" ON public.custom_kits FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "custom_kits_insert_own" ON public.custom_kits FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "custom_kits_update_own" ON public.custom_kits FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "custom_kits_delete_own" ON public.custom_kits FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- plans
CREATE TABLE public.plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kit_key text NOT NULL,
  kit_name text NOT NULL,
  title text NOT NULL,
  meter_right text,
  approved jsonb NOT NULL,
  answers jsonb NOT NULL,
  steps jsonb,
  custom_def jsonb,
  dest text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX plans_user_created_idx ON public.plans(user_id, created_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.plans TO authenticated;
GRANT ALL ON public.plans TO service_role;

ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "plans_select_own" ON public.plans FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "plans_insert_own" ON public.plans FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "plans_update_own" ON public.plans FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "plans_delete_own" ON public.plans FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- set_updated_at trigger fn
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_set_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- handle_new_user
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id) VALUES (NEW.id)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
