-- CS2 Life Sim v0.0.1 — Présence en temps réel (joueurs en ligne maintenant)
-- À exécuter dans : Supabase Dashboard -> SQL Editor -> Run

CREATE TABLE IF NOT EXISTS public.online_presence (
  device_id text PRIMARY KEY,
  last_seen timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.online_presence ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.online_presence FROM PUBLIC, anon, authenticated;

-- RPC de présence : 1 device_id = 1 joueur, purge > 2 min, plafond de capacité.
CREATE OR REPLACE FUNCTION public.ping_online_presence(p_device_id text)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  clean_id text;
  active_count integer;
BEGIN
  DELETE FROM public.online_presence
  WHERE last_seen < NOW() - INTERVAL '2 minutes';

  SELECT COUNT(*)::integer INTO active_count
  FROM public.online_presence;

  clean_id := LEFT(TRIM(COALESCE(p_device_id, '')), 80);
  IF clean_id !~ '^[a-zA-Z0-9_-]{8,80}$' THEN
    RETURN active_count;
  END IF;

  IF active_count < 5000 OR EXISTS (SELECT 1 FROM public.online_presence WHERE device_id = clean_id) THEN
    INSERT INTO public.online_presence (device_id, last_seen)
    VALUES (clean_id, NOW())
    ON CONFLICT (device_id)
    DO UPDATE SET last_seen = NOW();
  END IF;

  SELECT COUNT(*)::integer INTO active_count
  FROM public.online_presence;

  RETURN active_count;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.ping_online_presence(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ping_online_presence(text) TO anon, authenticated;
