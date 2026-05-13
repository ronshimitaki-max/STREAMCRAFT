-- ============================================================
-- StreamCraft — Recargas Pendientes (v2)
-- Buffer entre "cliente envía comprobante" y "se suma al saldo".
-- Una recarga pendiente NO afecta el saldo hasta ser aprobada.
-- Al aprobar, se inserta una transacción tipo Recarga (libro mayor).
-- ============================================================

CREATE TYPE estado_recarga_pendiente AS ENUM ('Pendiente', 'Aprobada', 'Rechazada');

CREATE TABLE recargas_pendientes (
  id                  UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  cliente_id          UUID          NOT NULL REFERENCES clientes(id) ON DELETE RESTRICT,
  monto               DECIMAL(10,2) NOT NULL CHECK (monto > 0),
  referencia_bancaria TEXT,
  notas               TEXT,
  estado              estado_recarga_pendiente NOT NULL DEFAULT 'Pendiente',
  motivo_rechazo      TEXT,
  created_at          TIMESTAMPTZ   NOT NULL DEFAULT now(),
  validated_at        TIMESTAMPTZ
);

CREATE INDEX idx_recargas_pend_estado ON recargas_pendientes(estado);
CREATE INDEX idx_recargas_pend_cliente ON recargas_pendientes(cliente_id);
CREATE INDEX idx_recargas_pend_created ON recargas_pendientes(created_at DESC);

-- RLS: solo el admin autenticado puede operar
ALTER TABLE recargas_pendientes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "solo_admin" ON recargas_pendientes
  FOR ALL USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- GRANTs explícitos (mismo patrón que migración 004)
GRANT ALL ON recargas_pendientes TO service_role, authenticated;
