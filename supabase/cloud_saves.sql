-- ============================================================================
-- CS2 Life Sim v0.0.1+ — Sauvegarde Cloud PC <-> Mobile PWA (4 slots + RLS)
-- À exécuter EN UNE SEULE FOIS dans : Supabase Dashboard -> SQL Editor -> Run
-- ============================================================================

-- 1. Table cloud_saves (clé composite user_id + slot 1..4, payload JSON borné)
CREATE TABLE IF NOT EXISTS public.cloud_saves (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  slot integer NOT NULL CHECK (slot BETWEEN 1 AND 4),
  payload jsonb NOT NULL CHECK (jsonb_typeof(payload) = 'object' AND octet_length(payload::text) <= 150000),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, slot)
);

-- 2. Activer Row Level Security (RLS strict : chaque joueur accède uniquement à ses slots)
ALTER TABLE public.cloud_saves ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.cloud_saves FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cloud_saves TO authenticated;

DROP POLICY IF EXISTS "cloud_saves_select_own" ON public.cloud_saves;
CREATE POLICY "cloud_saves_select_own"
  ON public.cloud_saves FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "cloud_saves_insert_own" ON public.cloud_saves;
CREATE POLICY "cloud_saves_insert_own"
  ON public.cloud_saves FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "cloud_saves_update_own" ON public.cloud_saves;
CREATE POLICY "cloud_saves_update_own"
  ON public.cloud_saves FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "cloud_saves_delete_own" ON public.cloud_saves;
CREATE POLICY "cloud_saves_delete_own"
  ON public.cloud_saves FOR DELETE
  USING (auth.uid() = user_id);
