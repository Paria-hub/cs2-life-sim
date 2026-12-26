-- ============================================================================
-- CS2 Life Sim v0.0.1 — Auth Comptes Joueurs, Profils RBAC & Admin Panel
-- À exécuter EN UNE SEULE FOIS dans : Supabase Dashboard -> SQL Editor -> Run
-- ============================================================================

-- 1. Table profiles liée à auth.users (RBAC strict : is_admin = false par défaut)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text UNIQUE NOT NULL CHECK (char_length(username) BETWEEN 2 AND 24 AND username ~ '^[a-zA-Z0-9_-]+$'),
  is_admin boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Activer Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.profiles FROM PUBLIC, anon;
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (username) ON public.profiles TO authenticated;
REVOKE UPDATE (is_admin) ON public.profiles FROM anon, authenticated;

-- Lecture de son propre profil uniquement
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own"
  ON public.profiles FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = id);

-- Mise à jour de son pseudo uniquement (is_admin protégé par REVOKE UPDATE colonne + trigger)
DROP POLICY IF EXISTS "profiles_update_own_username" ON public.profiles;
CREATE POLICY "profiles_update_own_username"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = id)
  WITH CHECK ((SELECT auth.uid()) = id);

CREATE OR REPLACE FUNCTION public.guard_profile_admin_flag()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NEW.is_admin IS DISTINCT FROM OLD.is_admin THEN
    RAISE EXCEPTION 'Forbidden: role flag cannot be modified';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_profile_admin_flag ON public.profiles;
CREATE TRIGGER trg_guard_profile_admin_flag
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_admin_flag();

-- 3. Trigger auto-création de profil lors de l'inscription Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  raw_name text;
  safe_name text;
BEGIN
  raw_name := COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data->>'username'), ''), split_part(NEW.email, '@', 1), 'Player');
  safe_name := LEFT(REGEXP_REPLACE(raw_name, '[^a-zA-Z0-9_-]', '', 'g'), 24);
  IF safe_name = '' THEN
    safe_name := 'Player';
  END IF;

  INSERT INTO public.profiles (id, username, is_admin)
  VALUES (NEW.id, safe_name || '_' || LEFT(NEW.id::text, 4), false)
  ON CONFLICT (id) DO NOTHING;

  -- Si le pseudo exact est libre, on l'utilise directement
  BEGIN
    UPDATE public.profiles SET username = safe_name WHERE id = NEW.id;
  EXCEPTION WHEN unique_violation THEN
    -- Garde le suffixe unique
    NULL;
  END;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 4. Sécurisation decrement_total_careers (jamais négatif + search_path verrouillé)
CREATE OR REPLACE FUNCTION public.decrement_total_careers()
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  UPDATE public.game_stats
  SET total_careers = GREATEST(0, total_careers - 1)
  WHERE id = 1;
$$;

-- 5. RPC Admin (vérifie le rôle côté serveur)
CREATE OR REPLACE FUNCTION public.admin_reset_stats()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND is_admin = true
  ) THEN
    RAISE EXCEPTION 'Forbidden: admin role required';
  END IF;

  UPDATE public.game_stats
  SET total_players = 0, total_careers = 0
  WHERE id = 1;

  RETURN true;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_reset_stats() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_reset_stats() TO authenticated;

-- 6. Reset manuel commenté pour éviter toute remise à zéro accidentelle :
-- UPDATE public.game_stats SET total_players = 0, total_careers = 0 WHERE id = 1;

-- ============================================================================
-- 7. POUR TE PASSER ADMIN APRÈS AVOIR CRÉÉ TON COMPTE DANS LE JEU :
-- Décommente la ligne ci-dessous, remplace ton pseudo (ou email) et exécute :
--
-- UPDATE public.profiles SET is_admin = true WHERE username = 'Paria';
-- ============================================================================
