-- ============================================================
-- StreamCraft — Extiende admin_action_type con eventos de admins
-- Para auditar creaciones, ediciones, eliminaciones, activaciones
-- y desactivaciones de admins.
-- ============================================================

ALTER TYPE admin_action_type ADD VALUE IF NOT EXISTS 'admin_creado';
ALTER TYPE admin_action_type ADD VALUE IF NOT EXISTS 'admin_editado';
ALTER TYPE admin_action_type ADD VALUE IF NOT EXISTS 'admin_eliminado';
ALTER TYPE admin_action_type ADD VALUE IF NOT EXISTS 'admin_desactivado';
ALTER TYPE admin_action_type ADD VALUE IF NOT EXISTS 'admin_reactivado';
