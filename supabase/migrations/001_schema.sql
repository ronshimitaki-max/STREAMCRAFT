-- ============================================================
-- StreamCraft — Schema inicial
-- Ejecutar en: Supabase > SQL Editor
-- ============================================================

-- ENUM types
CREATE TYPE estado_cliente AS ENUM ('Activo', 'Moroso', 'Inactivo');
CREATE TYPE estado_suscripcion AS ENUM ('Activa', 'Suspendida');
CREATE TYPE tipo_movimiento AS ENUM ('Recarga', 'Consumo_Servicio', 'Ajuste_Penalidad');

-- ── Tabla A: Clientes ─────────────────────────────────────────
CREATE TABLE clientes (
  id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre_completo     TEXT        NOT NULL,
  telefono_whatsapp   TEXT        UNIQUE NOT NULL,
  saldo_actual        DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  estado              estado_cliente NOT NULL DEFAULT 'Activo',
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ── Tabla B: Cuentas Maestras (Inventario) ────────────────────
CREATE TABLE cuentas_maestras (
  id                          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  proveedor                   TEXT        NOT NULL,
  correo_acceso               TEXT        NOT NULL,
  password_acceso             TEXT        NOT NULL,
  capacidad_total             INTEGER     NOT NULL CHECK (capacidad_total > 0),
  slots_ocupados              INTEGER     NOT NULL DEFAULT 0 CHECK (slots_ocupados >= 0),
  costo_operativo_mensual     DECIMAL(10,2) NOT NULL,
  fecha_proxima_renovacion    DATE        NOT NULL,
  created_at                  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ── Tabla C: Suscripciones Activas (Conexión) ─────────────────
CREATE TABLE suscripciones_activas (
  id                      UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  cliente_id              UUID          NOT NULL REFERENCES clientes(id) ON DELETE RESTRICT,
  cuenta_id               UUID          NOT NULL REFERENCES cuentas_maestras(id) ON DELETE RESTRICT,
  nombre_perfil           TEXT          NOT NULL,
  pin_perfil              TEXT,
  precio_pactado_mensual  DECIMAL(10,2) NOT NULL,
  fecha_proximo_cobro     DATE          NOT NULL DEFAULT CURRENT_DATE,
  estado_suscripcion      estado_suscripcion NOT NULL DEFAULT 'Activa',
  corte_manual_at         TIMESTAMPTZ,
  created_at              TIMESTAMPTZ   NOT NULL DEFAULT now()
);

-- ── Tabla D: Transacciones (Libro Mayor Inmutable) ────────────
CREATE TABLE transacciones (
  id                      UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  cliente_id              UUID          NOT NULL REFERENCES clientes(id) ON DELETE RESTRICT,
  tipo_movimiento         tipo_movimiento NOT NULL,
  monto                   DECIMAL(10,2) NOT NULL,
  suscripcion_relacionada UUID          REFERENCES suscripciones_activas(id) ON DELETE SET NULL,
  referencia_bancaria     TEXT,
  notas                   TEXT,
  fecha_movimiento        TIMESTAMPTZ   NOT NULL DEFAULT now()
);

-- Índices para performance en consultas frecuentes
CREATE INDEX idx_subs_cliente ON suscripciones_activas(cliente_id);
CREATE INDEX idx_subs_cuenta ON suscripciones_activas(cuenta_id);
CREATE INDEX idx_subs_estado ON suscripciones_activas(estado_suscripcion);
CREATE INDEX idx_subs_cobro ON suscripciones_activas(fecha_proximo_cobro);
CREATE INDEX idx_tx_cliente ON transacciones(cliente_id);
CREATE INDEX idx_tx_fecha ON transacciones(fecha_movimiento DESC);
CREATE INDEX idx_cuentas_renovacion ON cuentas_maestras(fecha_proxima_renovacion);
