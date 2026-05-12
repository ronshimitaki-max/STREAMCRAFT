-- ============================================================
-- StreamCraft — Funciones y Triggers
-- ============================================================

-- ── Función atómica de cobro ──────────────────────────────────
-- Descuenta saldo + registra transacción en una operación atómica.
-- Retorna 'COBRADO' o 'SUSPENDIDO'.
CREATE OR REPLACE FUNCTION cobrar_suscripcion(p_suscripcion_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_cliente_id  UUID;
  v_precio      DECIMAL(10,2);
  v_saldo       DECIMAL(10,2);
  v_nueva_fecha DATE;
BEGIN
  -- Bloquea la fila para evitar race conditions
  SELECT sa.cliente_id, sa.precio_pactado_mensual, c.saldo_actual
  INTO   v_cliente_id, v_precio, v_saldo
  FROM   suscripciones_activas sa
  JOIN   clientes c ON c.id = sa.cliente_id
  WHERE  sa.id = p_suscripcion_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN 'ERROR_NOT_FOUND';
  END IF;

  IF v_saldo >= v_precio THEN
    -- Descontar saldo del cliente
    UPDATE clientes
    SET    saldo_actual = saldo_actual - v_precio
    WHERE  id = v_cliente_id;

    -- Registrar transacción (inmutable)
    INSERT INTO transacciones (cliente_id, tipo_movimiento, monto, suscripcion_relacionada)
    VALUES (v_cliente_id, 'Consumo_Servicio', -v_precio, p_suscripcion_id);

    -- Avanzar fecha de próximo cobro +30 días
    UPDATE suscripciones_activas
    SET    fecha_proximo_cobro = fecha_proximo_cobro + INTERVAL '30 days'
    WHERE  id = p_suscripcion_id;

    RETURN 'COBRADO';
  ELSE
    -- Saldo insuficiente: suspender y marcar moroso
    UPDATE suscripciones_activas
    SET    estado_suscripcion = 'Suspendida'
    WHERE  id = p_suscripcion_id;

    UPDATE clientes
    SET    estado = 'Moroso'
    WHERE  id = v_cliente_id;

    RETURN 'SUSPENDIDO';
  END IF;
END;
$$;

-- ── Trigger: mantener slots_ocupados sincronizado ─────────────
CREATE OR REPLACE FUNCTION sync_slots_ocupados()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_cuenta_id UUID;
BEGIN
  v_cuenta_id := COALESCE(NEW.cuenta_id, OLD.cuenta_id);

  UPDATE cuentas_maestras
  SET    slots_ocupados = (
    SELECT COUNT(*)
    FROM   suscripciones_activas
    WHERE  cuenta_id = v_cuenta_id
      AND  estado_suscripcion = 'Activa'
  )
  WHERE id = v_cuenta_id;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_sync_slots
AFTER INSERT OR UPDATE OF estado_suscripcion OR DELETE
ON suscripciones_activas
FOR EACH ROW
EXECUTE FUNCTION sync_slots_ocupados();
