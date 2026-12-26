-- CS2 Life Sim v0.0.1 — Script de remise à zéro propre des stats globales de test
-- À exécuter dans Supabase SQL Editor si d'anciennes sessions localhost/QA ont gonflé les compteurs.

-- 1. Reset manuel commenté pour éviter toute remise à zéro accidentelle :
-- UPDATE public.game_stats SET total_players = 0, total_careers = 0 WHERE id = 1;

-- 2. Garantit que decrement_total_careers ne descende jamais sous 0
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

-- 3. (Optionnel) Si tu as une table de présence en ligne : purge des sessions expirées (> 2 minutes)
-- DELETE FROM public.online_presence WHERE last_seen < NOW() - INTERVAL '2 minutes';
