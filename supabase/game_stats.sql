-- ============================================================================
-- CS2 Life Sim — Global telemetry counters (`game_stats`) & RPCs
-- Execute in Supabase Dashboard -> SQL Editor -> Run
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.game_stats (
  id integer PRIMARY KEY CHECK (id = 1),
  total_players bigint NOT NULL DEFAULT 0,
  total_careers bigint NOT NULL DEFAULT 0
);

INSERT INTO public.game_stats (id, total_players, total_careers)
VALUES (1, 0, 0)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.game_stats ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.game_stats FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.game_stats TO anon, authenticated;

DROP POLICY IF EXISTS "game_stats_select_public" ON public.game_stats;
CREATE POLICY "game_stats_select_public"
  ON public.game_stats FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS private.stats_rate_limit (
  fn_name text PRIMARY KEY,
  last_called timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON private.stats_rate_limit FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.increment_total_players()
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  UPDATE public.game_stats SET total_players = total_players + 1 WHERE id = 1;
$$;

CREATE OR REPLACE FUNCTION public.increment_total_careers()
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  UPDATE public.game_stats SET total_careers = total_careers + 1 WHERE id = 1;
$$;

CREATE OR REPLACE FUNCTION public.decrement_total_careers()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_prev timestamptz;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT last_called INTO v_prev
  FROM private.stats_rate_limit
  WHERE fn_name = 'decrement_total_careers'
  FOR UPDATE;

  IF v_prev IS NOT NULL AND v_prev > now() - INTERVAL '5 seconds' THEN
    RETURN;
  END IF;

  INSERT INTO private.stats_rate_limit (fn_name, last_called)
  VALUES ('decrement_total_careers', now())
  ON CONFLICT (fn_name) DO UPDATE SET last_called = now();

  UPDATE public.game_stats
  SET total_careers = GREATEST(0, total_careers - 1)
  WHERE id = 1;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.increment_total_players() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.increment_total_players() TO anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.increment_total_careers() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.increment_total_careers() TO anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.decrement_total_careers() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.decrement_total_careers() TO authenticated;
