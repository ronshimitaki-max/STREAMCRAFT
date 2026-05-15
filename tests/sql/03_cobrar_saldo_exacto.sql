-- ============================================================
-- Test: cobrar_suscripcion — saldo exactamente igual al precio
-- Edge case: ¿se cobra cuando saldo == precio? Debe COBRAR y dejar saldo 0.
-- ============================================================

BEGIN;

DO $$
DECLARE
  v_cliente_id UUID;
  v_cuenta_id  UUID;
  v_sub_id     UUID;
  v_result     TEXT;
  v_saldo      DECIMAL;
BEGIN
  INSERT INTO clientes (nombre_completo, telefono_whatsapp, saldo_actual, estado)
  VALUES ('TEST_Saldo_Exacto', '18095551003', 500.00, 'Activo')
  RETURNING id INTO v_cliente_id;

  INSERT INTO cuentas_maestras (proveedor, correo_acceso, password_acceso, capacidad_total, costo_operativo_mensual, fecha_proxima_renovacion)
  VALUES ('TEST_Max', 'test3@test.com', 'pwd', 3, 400.00, CURRENT_DATE + 30)
  RETURNING id INTO v_cuenta_id;

  INSERT INTO suscripciones_activas (cliente_id, cuenta_id, nombre_perfil, precio_pactado_mensual, fecha_proximo_cobro, estado_suscripcion)
  VALUES (v_cliente_id, v_cuenta_id, 'PerfilTest', 500.00, CURRENT_DATE - 1, 'Activa')
  RETURNING id INTO v_sub_id;

  SELECT cobrar_suscripcion(v_sub_id) INTO v_result;

  IF v_result != 'COBRADO' THEN
    RAISE EXCEPTION 'FAILED: con saldo == precio, esperaba COBRADO, obtuve %', v_result;
  END IF;

  SELECT saldo_actual INTO v_saldo FROM clientes WHERE id = v_cliente_id;
  IF v_saldo != 0 THEN
    RAISE EXCEPTION 'FAILED: saldo esperado 0, obtuve %', v_saldo;
  END IF;

  RAISE NOTICE 'Test PASSED: saldo == precio cobra correctamente y deja saldo 0';
END $$;

ROLLBACK;
