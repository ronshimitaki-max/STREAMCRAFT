-- ============================================================
-- StreamCraft — Multi-admin con roles
-- Extiende auth.users con un rol y estado activo.
-- Roles:
--   owner    → todo (incluye gestionar otros admins)
--   admin    → todo excepto gestionar admins
--   operator → solo operaciones del día (recargas, cortes, slots)
-- ============================================================

CREATE TYPE admin_role AS ENUM ('owner', 'admin', 'operator');

CREATE TABLE admin_users (
  id            UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id  UUID         NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  email         TEXT         NOT NULL UNIQUE,
  nombre        TEXT,
  role          admin_role   NOT NULL DEFAULT 'operator',
  active        BOOLEAN      NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_admin_users_auth   ON admin_users(auth_user_id);
CREATE INDEX idx_admin_users_email  ON admin_users(email);
CREATE INDEX idx_admin_users_active ON admin_users(active);

ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;

-- Todo admin autenticado puede LEER la tabla (para ver compañeros)
CREATE POLICY "admin_select" ON admin_users
  FOR SELECT USING (auth.uid() IS NOT NULL);

-- INSERT/UPDATE/DELETE solo vía service_role (Server Actions)
-- Los chequeos de rol se hacen en el código de las actions

GRANT SELECT ON admin_users TO authenticated;
GRANT ALL ON admin_users TO service_role;

-- ============================================================
-- BOOTSTRAP — IMPORTANTE
-- Después de aplicar esta migración, marca al user inicial como 'owner'.
-- Reemplaza tu_email@example.com por el email con el que entras hoy.
-- ============================================================
--
-- INSERT INTO admin_users (auth_user_id, email, nombre, role, active)
-- SELECT id, email, email, 'owner', true
-- FROM auth.users
-- WHERE email = 'tu_email@example.com';
--
-- ============================================================
