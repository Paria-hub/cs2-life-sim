-- CS2 Life Sim v0.0.1 — Présence en temps réel (joueurs en ligne maintenant)
-- À exécuter dans : Supabase Dashboard -> SQL Editor -> Run

CREATE TABLE IF NOT EXISTS public.online_presence (
  device_id text PRIMARY KEY,
  last_seen timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.online_presence ENABLE ROW LEVEL SECURITY;

-- RPC sécurisée : enregistre le heartbeat de l'appareil (1 device_id = 1 joueur, même sur 5 onglets),
-- purge les sessions inactives (> 2 min), et renvoie le nombre EXACT de joueurs en ligne maintenant.
CREATE OR REPLACE FUNCTION public.ping_online_presence(p_device_id text)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  active_count integer;
BEGIN
  IF p_device_id IS NULL OR LENGTH(TRIM(p_device_id)) < 8 THEN
    SELECT COUNT(*)::integer INTO active_count
    FROM public.online_presence
    WHERE last_seen >= NOW() - INTERVAL '2 minutes';
    RETURN active_count;
  END IF;

  INSERT INTO public.online_presence (device_id, last_seen)
  VALUES (LEFT(TRIM(p_device_id), 80), NOW())
  ON CONFLICT (device_id)
  DO UPDATE SET last_seen = NOW();

  DELETE FROM public.online_presence
  WHERE last_seen < NOW() - INTERVAL '2 minutes';

  SELECT COUNT(*)::integer INTO active_count
  FROM public.online_presence;

  RETURN active_count;
END;
$$;

GRANT EXECUTE ON FUNCTION public.ping_online_presence(text) TO anon, authenticated;
