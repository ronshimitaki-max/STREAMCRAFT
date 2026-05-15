-- ============================================================
-- Test: cobrar_suscripcion — caso exitoso (saldo suficiente)
-- Espera: COBRADO, saldo descontado, transacción insertada, fecha +30d
-- Cómo correr: Pegar todo este bloque en Supabase → SQL Editor → Run.
-- Si todo pasa verás: "Test PASSED: cobro exitoso". Si falla, RAISE EXCEPTION.
-- El BEGIN/ROLLBACK garantiza que NO queda data de prueba en la base.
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
  v_fecha_orig DATE := CURRENT_DATE - 1;
  v_fecha_new  DATE;
  v_tx_count   INTEGER;
BEGIN
  -- Setup
  INSERT INTO clientes (nombre_completo, telefono_whatsapp, saldo_actual, estado)
  VALUES ('TEST_Cobro_Exitoso', '18095551001', 1000.00, 'Activo')
  RETURNING id INTO v_cliente_id;

  INSERT INTO cuentas_maestras (proveedor, correo_acceso, password_acceso, capacidad_total, costo_operativo_mensual, fecha_proxima_renovacion)
  VALUES ('TEST_Netflix', 'test1@test.com', 'pwd', 4, 800.00, CURRENT_DATE + 30)
  RETURNING id INTO v_cuenta_id;

  INSERT INTO suscripciones_activas (cliente_id, cuenta_id, nombre_perfil, precio_pactado_mensual, fecha_proximo_cobro, estado_suscripcion)
  VALUES (v_cliente_id, v_cuenta_id, 'PerfilTest', 500.00, v_fecha_orig, 'Activa')
  RETURNING id INTO v_sub_id;

  -- Act
  SELECT cobrar_suscripcion(v_sub_id) INTO v_result;

  -- Assertions
  IF v_result != 'COBRADO' THEN
    RAISE EXCEPTION 'FAILED: esperaba COBRADO, obtuve %', v_result;
  END IF;

  SELECT saldo_actual, estado INTO v_saldo, v_estado_cli FROM clientes WHERE id = v_cliente_id;
  IF v_saldo != 500.00 THEN
    RAISE EXCEPTION 'FAILED: saldo esperado 500.00, obtuve %', v_saldo;
  END IF;
  IF v_estado_cli != 'Activo' THEN
    RAISE EXCEPTION 'FAILED: estado cliente esperado Activo, obtuve %', v_estado_cli;
  END IF;

  SELECT estado_suscripcion, fecha_proximo_cobro INTO v_estado_sub, v_fecha_new
  FROM suscripciones_activas WHERE id = v_sub_id;
  IF v_estado_sub != 'Activa' THEN
    RAISE EXCEPTION 'FAILED: suscripción esperada Activa, obtuve %', v_estado_sub;
  END IF;
  IF v_fecha_new != v_fecha_orig + INTERVAL '30 days' THEN
    RAISE EXCEPTION 'FAILED: fecha esperada %, obtuve %', v_fecha_orig + INTERVAL '30 days', v_fecha_new;
  END IF;

  SELECT COUNT(*) INTO v_tx_count
  FROM transacciones WHERE suscripcion_relacionada = v_sub_id AND tipo_movimiento = 'Consumo_Servicio';
  IF v_tx_count != 1 THEN
    RAISE EXCEPTION 'FAILED: esperaba 1 transacción, obtuve %', v_tx_count;
  END IF;

  RAISE NOTICE 'Test PASSED: cobro exitoso (saldo 1000 → 500, fecha avanzó +30d, 1 transacción)';
END $$;

ROLLBACK;
