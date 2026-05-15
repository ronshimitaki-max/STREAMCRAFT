-- ============================================================
-- Test: cobrar_suscripcion — dos cobros consecutivos
-- Escenario: cliente con saldo para 2 meses, se cobra 2 veces.
-- Espera: 2 transacciones, saldo bajó 2× precio, fecha avanzó 2×30d.
-- ============================================================

BEGIN;

DO $$
DECLARE
  v_cliente_id UUID;
  v_cuenta_id  UUID;
  v_sub_id     UUID;
  v_fecha_ini  DATE := CURRENT_DATE - 5;
  v_fecha_fin  DATE;
  v_saldo      DECIMAL;
  v_count      INTEGER;
BEGIN
  INSERT INTO clientes (nombre_completo, telefono_whatsapp, saldo_actual, estado)
  VALUES ('TEST_Dos_Cobros', '18095551005', 1200.00, 'Activo')
  RETURNING id INTO v_cliente_id;

  INSERT INTO cuentas_maestras (proveedor, correo_acceso, password_acceso, capacidad_total, costo_operativo_mensual, fecha_proxima_renovacion)
  VALUES ('TEST_HBO', 'test5@test.com', 'pwd', 3, 400.00, CURRENT_DATE + 30)
  RETURNING id INTO v_cuenta_id;

  INSERT INTO suscripciones_activas (cliente_id, cuenta_id, nombre_perfil, precio_pactado_mensual, fecha_proximo_cobro, estado_suscripcion)
  VALUES (v_cliente_id, v_cuenta_id, 'PerfilTest', 500.00, v_fecha_ini, 'Activa')
  RETURNING id INTO v_sub_id;

  -- Primer cobro
  PERFORM cobrar_suscripcion(v_sub_id);
  -- Segundo cobro
  PERFORM cobrar_suscripcion(v_sub_id);

  SELECT saldo_actual INTO v_saldo FROM clientes WHERE id = v_cliente_id;
  IF v_saldo != 200.00 THEN
    RAISE EXCEPTION 'FAILED: saldo esperado 200 (1200 - 2*500), obtuve %', v_saldo;
  END IF;

  SELECT fecha_proximo_cobro INTO v_fecha_fin FROM suscripciones_activas WHERE id = v_sub_id;
  IF v_fecha_fin != v_fecha_ini + INTERVAL '60 days' THEN
    RAISE EXCEPTION 'FAILED: fecha esperada +60d (%), obtuve %', v_fecha_ini + INTERVAL '60 days', v_fecha_fin;
  END IF;

  SELECT COUNT(*) INTO v_count
  FROM transacciones WHERE suscripcion_relacionada = v_sub_id;
  IF v_count != 2 THEN
    RAISE EXCEPTION 'FAILED: esperaba 2 transacciones, obtuve %', v_count;
  END IF;

  RAISE NOTICE 'Test PASSED: 2 cobros consecutivos descuentan correctamente y generan 2 transacciones';
END $$;

ROLLBACK;
