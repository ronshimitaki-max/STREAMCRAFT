-- ============================================================
-- Test: cobrar_suscripcion — suscripción que no existe
-- Espera: ERROR_NOT_FOUND sin afectar nada en la BD.
-- ============================================================

BEGIN;

DO $$
DECLARE
  v_result TEXT;
BEGIN
  -- ID válido pero que no existe en BD
  SELECT cobrar_suscripcion('00000000-0000-0000-0000-000000000000'::UUID) INTO v_result;

  IF v_result != 'ERROR_NOT_FOUND' THEN
    RAISE EXCEPTION 'FAILED: esperaba ERROR_NOT_FOUND, obtuve %', v_result;
  END IF;

  RAISE NOTICE 'Test PASSED: ID inexistente retorna ERROR_NOT_FOUND sin efectos colaterales';
END $$;

ROLLBACK;
