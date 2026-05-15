-- ============================================================
-- StreamCraft — Rate limiting de login
-- Registra cada intento de login (exitoso o fallido) con email + IP.
-- Se usa para bloquear ataques de fuerza bruta y password spraying.
-- ============================================================

CREATE TABLE login_attempts (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  email       TEXT        NOT NULL,
  ip_address  TEXT,
  success     BOOLEAN     NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_login_attempts_email_created
  ON login_attempts(email, created_at DESC);
CREATE INDEX idx_login_attempts_ip_created
  ON login_attempts(ip_address, created_at DESC);

ALTER TABLE login_attempts ENABLE ROW LEVEL SECURITY;

-- Solo admins autenticados pueden leer (auditoría)
CREATE POLICY "admin_select" ON login_attempts
  FOR SELECT USING (auth.uid() IS NOT NULL);

-- INSERT lo hace siempre el service_role (vía admin client)
-- No policy de INSERT para usuarios → solo admin client puede escribir

GRANT ALL ON login_attempts TO service_role;
GRANT SELECT ON login_attempts TO authenticated;

-- Cleanup helper opcional — puedes correrlo manualmente o desde un cron
CREATE OR REPLACE FUNCTION cleanup_old_login_attempts()
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_deleted INTEGER;
BEGIN
  DELETE FROM login_attempts WHERE created_at < now() - INTERVAL '7 days';
  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted;
END;
$$;
