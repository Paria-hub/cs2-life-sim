-- ============================================================================
-- CS2 Life Sim v0.0.1+ — Validation Anti-Triche HoF & Classement Saisonnier
-- À exécuter dans Supabase SQL Editor si souhaité pour la validation serveur.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.submit_hof_score(
  p_name text,
  p_account_username text,
  p_legacy_score integer,
  p_majors integer,
  p_rating numeric,
  p_fans integer
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_verified_username text;
BEGIN
  IF p_legacy_score IS NULL OR p_legacy_score < 0 OR p_legacy_score > 150000 THEN
    RAISE EXCEPTION 'legacy_score out of bounds';
  END IF;
  IF p_majors IS NULL OR p_majors < 0 OR p_majors > 20 THEN
    RAISE EXCEPTION 'majors out of bounds';
  END IF;
  IF p_rating IS NULL OR p_rating < 0.40 OR p_rating > 1.75 THEN
    RAISE EXCEPTION 'rating out of bounds';
  END IF;
  IF p_fans IS NULL OR p_fans < 0 OR p_fans > 100000000 THEN
    RAISE EXCEPTION 'fans out of bounds';
  END IF;

  SELECT username INTO v_verified_username
  FROM public.profiles
  WHERE id = auth.uid();

  INSERT INTO public.hof_scores (name, account_username, legacy_score, majors, rating, fans)
  VALUES (
    left(coalesce(p_name, 'Player'), 24),
    left(coalesce(v_verified_username, p_account_username, ''), 24),
    p_legacy_score,
    p_majors,
    p_rating,
    p_fans
  );
END;
$$;
