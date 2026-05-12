-- ============================================================
-- StreamCraft — GRANTs explícitos
-- ============================================================
-- Necesario porque en algunos proyectos de Supabase los GRANTs por defecto
-- a service_role/authenticated NO se aplican al crear tablas en SQL Editor.
-- Sin esto, queries con el admin client fallan con "permission denied for table X"
-- aunque la service_role key sea correcta.
-- ============================================================

-- service_role (usado por Server Actions a través del admin client)
GRANT USAGE ON SCHEMA public TO service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO service_role;

-- authenticated (por si en algún momento se usan client/server con cookies)
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Default privileges para futuras tablas/secuencias
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL ON TABLES TO service_role, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL ON SEQUENCES TO service_role, authenticated;
