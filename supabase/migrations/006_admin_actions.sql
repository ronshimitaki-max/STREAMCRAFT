-- ============================================================
-- StreamCraft — Auditoría / Admin Actions Log
-- Tabla inmutable que registra QUIÉN hizo QUÉ y CUÁNDO.
-- Sin políticas de UPDATE/DELETE → append-only.
-- ============================================================

CREATE TYPE admin_action_type AS ENUM (
  'cliente_creado',
  'cliente_editado',
  'cliente_eliminado',
  'recarga_aprobada',
  'recarga_pendiente_creada',
  'recarga_rechazada',
  'cuenta_creada',
  'cuenta_editada',
  'cuenta_eliminada',
  'slot_asignado',
  'suscripcion_suspendida',
  'suscripcion_reactivada',
  'corte_confirmado',
  'cobro_manual_ejecutado',
  'password_revelada'
);

CREATE TABLE admin_actions (
  id           UUID              PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id     UUID,
  admin_email  TEXT,
  action       admin_action_type NOT NULL,
  target_type  TEXT,
  target_id    UUID,
  description  TEXT              NOT NULL,
  metadata     JSONB,
  created_at   TIMESTAMPTZ       NOT NULL DEFAULT now()
);

CREATE INDEX idx_admin_actions_created ON admin_actions(created_at DESC);
CREATE INDEX idx_admin_actions_action  ON admin_actions(action);
CREATE INDEX idx_admin_actions_target  ON admin_actions(target_type, target_id);
CREATE INDEX idx_admin_actions_admin   ON admin_actions(admin_id);

-- RLS: append-only para auditados, SELECT siempre permitido al admin
ALTER TABLE admin_actions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admin_select" ON admin_actions
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "admin_insert" ON admin_actions
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

-- Sin policies de UPDATE/DELETE — el log es inmutable

GRANT SELECT, INSERT ON admin_actions TO service_role, authenticated;
