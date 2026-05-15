-- ============================================================
-- Test: cobrar_suscripcion — saldo insuficiente
-- Espera: SUSPENDIDO, cliente queda Moroso, suscripción Suspendida,
--         SIN transacción insertada (no se cobró nada).
-- ============================================================

BEGIN;

DO $$
DECLARE
  v_cliente_id UUID;
  v_cuenta_id  UUID;
  v_sub_id     UUID;
  v_result     TEXT;
  v_saldo      DECIMAL;
  v_estado_cli TEXT;
  v_estado_sub TEXT;
  v_tx_count   INTEGER;
BEGIN
  INSERT INTO clientes (nombre_completo, telefono_whatsapp, saldo_actual, estado)
  VALUES ('TEST_Cobro_Insuficiente', '18095551002', 100.00, 'Activo')
  RETURNING id INTO v_cliente_id;

  INSERT INTO cuentas_maestras (proveedor, correo_acceso, password_acceso, capacidad_total, costo_operativo_mensual, fecha_proxima_renovacion)
  VALUES ('TEST_Disney', 'test2@test.com', 'pwd', 4, 600.00, CURRENT_DATE + 30)
  RETURNING id INTO v_cuenta_id;

  INSERT INTO suscripciones_activas (cliente_id, cuenta_id, nombre_perfil, precio_pactado_mensual, fecha_proximo_cobro, estado_suscripcion)
  VALUES (v_cliente_id, v_cuenta_id, 'PerfilTest', 500.00, CURRENT_DATE - 1, 'Activa')
  RETURNING id INTO v_sub_id;

  SELECT cobrar_suscripcion(v_sub_id) INTO v_result;

  IF v_result != 'SUSPENDIDO' THEN
    RAISE EXCEPTION 'FAILED: esperaba SUSPENDIDO, obtuve %', v_result;
  END IF;

  SELECT saldo_actual, estado INTO v_saldo, v_estado_cli FROM clientes WHERE id = v_cliente_id;
  IF v_saldo != 100.00 THEN
    RAISE EXCEPTION 'FAILED: saldo NO debió cambiar. Esperaba 100, obtuve %', v_saldo;
  END IF;
  IF v_estado_cli != 'Moroso' THEN
    RAISE EXCEPTION 'FAILED: cliente esperado Moroso, obtuve %', v_estado_cli;
  END IF;

  SELECT estado_suscripcion INTO v_estado_sub FROM suscripciones_activas WHERE id = v_sub_id;
  IF v_estado_sub != 'Suspendida' THEN
    RAISE EXCEPTION 'FAILED: suscripción esperada Suspendida, obtuve %', v_estado_sub;
  END IF;

  SELECT COUNT(*) INTO v_tx_count
  FROM transacciones WHERE suscripcion_relacionada = v_sub_id;
  IF v_tx_count != 0 THEN
    RAISE EXCEPTION 'FAILED: NO debió haber transacciones, obtuve %', v_tx_count;
  END IF;

  RAISE NOTICE 'Test PASSED: saldo insuficiente correctamente bloqueado (sin cobro, cliente moroso, suscripción suspendida)';
END $$;

ROLLBACK;
