-- ============================================================================
-- Políticas RLS (Row Level Security) para Supabase - Poe2-GuiaBuild
-- Seguindo as diretrizes de segurança Supabase:
-- 1. RLS habilitado em todas as tabelas do schema public
-- 2. Uso explícito de TO anon / TO authenticated (nunca auth.role())
-- 3. Tabelas de Auth.js protegidas contra leitura/escrita direta pela Data API
-- ============================================================================

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verification_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.poe_classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ascendancies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_entities_db ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.builds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.build_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.build_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_saved_builds ENABLE ROW LEVEL SECURITY;

-- Catálogo público de leitura (anon + authenticated)
DROP POLICY IF EXISTS "public_read_patches" ON public.patches;
CREATE POLICY "public_read_patches" ON public.patches
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_read_classes" ON public.poe_classes;
CREATE POLICY "public_read_classes" ON public.poe_classes
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_read_ascendancies" ON public.ascendancies;
CREATE POLICY "public_read_ascendancies" ON public.ascendancies
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_read_entities" ON public.game_entities_db;
CREATE POLICY "public_read_entities" ON public.game_entities_db
  FOR SELECT TO anon, authenticated USING (true);

-- Builds publicadas são visíveis a todos; rascunhos apenas ao autor (via backend Drizzle)
DROP POLICY IF EXISTS "public_read_published_builds" ON public.builds;
CREATE POLICY "public_read_published_builds" ON public.builds
  FOR SELECT TO anon, authenticated USING (status = 'published');

DROP POLICY IF EXISTS "public_read_published_variants" ON public.build_variants;
CREATE POLICY "public_read_published_variants" ON public.build_variants
  FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.builds b
      WHERE b.id = build_variants.build_id AND b.status = 'published'
    )
  );

DROP POLICY IF EXISTS "public_read_comments" ON public.comments;
CREATE POLICY "public_read_comments" ON public.comments
  FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.builds b
      WHERE b.id = comments.build_id AND b.status = 'published'
    )
  );

-- Nota: As tabelas users, accounts, sessions, verification_tokens e
-- user_saved_builds permanecem sem políticas para anon/authenticated na Data API,
-- sendo acessadas exclusivamente pelo servidor Next.js (Auth.js + Drizzle ORM)
-- sempre validando session.user.id.

CREATE INDEX IF NOT EXISTS user_saved_builds_user_updated_idx
  ON public.user_saved_builds (user_id, updated_at DESC);

-- Snapshots públicos (Economia, Ladder e Castelos)
ALTER TABLE IF EXISTS public.data_snapshots ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_read_data_snapshots" ON public.data_snapshots;
CREATE POLICY "public_read_data_snapshots" ON public.data_snapshots
  FOR SELECT TO anon, authenticated USING (true);
