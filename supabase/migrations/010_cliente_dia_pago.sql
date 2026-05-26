-- ============================================================
-- StreamCraft — Agregar columna dia_pago a clientes
-- Permite indicar qué día de cada mes debe pagar el cliente.
-- ============================================================

ALTER TABLE clientes 
ADD COLUMN dia_pago INTEGER CHECK (dia_pago >= 1 AND dia_pago <= 31);
