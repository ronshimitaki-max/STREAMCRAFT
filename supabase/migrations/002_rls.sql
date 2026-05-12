-- ============================================================
-- StreamCraft — Row Level Security (RLS)
-- Solo el administrador autenticado puede operar
-- ============================================================

ALTER TABLE clientes             ENABLE ROW LEVEL SECURITY;
ALTER TABLE cuentas_maestras     ENABLE ROW LEVEL SECURITY;
ALTER TABLE suscripciones_activas ENABLE ROW LEVEL SECURITY;
ALTER TABLE transacciones        ENABLE ROW LEVEL SECURITY;

-- Política: solo usuarios autenticados (el admin)
CREATE POLICY "solo_admin" ON clientes
  FOR ALL USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "solo_admin" ON cuentas_maestras
  FOR ALL USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "solo_admin" ON suscripciones_activas
  FOR ALL USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- Transacciones: el admin puede leer e insertar, pero NO borrar ni editar
CREATE POLICY "admin_select" ON transacciones
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "admin_insert" ON transacciones
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
