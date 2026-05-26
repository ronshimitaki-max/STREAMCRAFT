export type EstadoCliente = 'Activo' | 'Moroso' | 'Inactivo'
export type EstadoSuscripcion = 'Activa' | 'Suspendida'
export type TipoMovimiento = 'Recarga' | 'Consumo_Servicio' | 'Ajuste_Penalidad'

export interface Cliente {
  id: string
  nombre_completo: string
  telefono_whatsapp: string
  saldo_actual: number
  estado: EstadoCliente
  dia_pago: number | null
  created_at: string
}

export interface CuentaMaestra {
  id: string
  proveedor: string
  correo_acceso: string
  password_acceso: string
  capacidad_total: number
  slots_ocupados: number
  costo_operativo_mensual: number
  fecha_proxima_renovacion: string
  created_at: string
}

export interface SuscripcionActiva {
  id: string
  cliente_id: string
  cuenta_id: string
  nombre_perfil: string
  pin_perfil: string | null
  precio_pactado_mensual: number
  fecha_proximo_cobro: string
  estado_suscripcion: EstadoSuscripcion
  corte_manual_at: string | null
  created_at: string
  clientes?: Cliente
  cuentas_maestras?: CuentaMaestra
}

export interface Transaccion {
  id: string
  cliente_id: string
  tipo_movimiento: TipoMovimiento
  monto: number
  suscripcion_relacionada: string | null
  referencia_bancaria: string | null
  notas: string | null
  fecha_movimiento: string
  clientes?: { nombre_completo: string }
}

export type AdminRole = 'owner' | 'admin' | 'operator'

export interface AdminUser {
  id: string
  auth_user_id: string
  email: string
  nombre: string | null
  role: AdminRole
  active: boolean
  created_at: string
  updated_at: string
}

export type AdminActionType =
  | 'cliente_creado'
  | 'cliente_editado'
  | 'cliente_eliminado'
  | 'recarga_aprobada'
  | 'recarga_pendiente_creada'
  | 'recarga_rechazada'
  | 'cuenta_creada'
  | 'cuenta_editada'
  | 'cuenta_eliminada'
  | 'slot_asignado'
  | 'suscripcion_suspendida'
  | 'suscripcion_reactivada'
  | 'corte_confirmado'
  | 'cobro_manual_ejecutado'
  | 'password_revelada'
  | 'admin_creado'
  | 'admin_editado'
  | 'admin_eliminado'
  | 'admin_desactivado'
  | 'admin_reactivado'

export interface AdminAction {
  id: string
  admin_id: string | null
  admin_email: string | null
  action: AdminActionType
  target_type: string | null
  target_id: string | null
  description: string
  metadata: Record<string, unknown> | null
  created_at: string
}

export type EstadoRecargaPendiente = 'Pendiente' | 'Aprobada' | 'Rechazada'

export interface RecargaPendiente {
  id: string
  cliente_id: string
  monto: number
  referencia_bancaria: string | null
  notas: string | null
  estado: EstadoRecargaPendiente
  motivo_rechazo: string | null
  created_at: string
  validated_at: string | null
  clientes?: { nombre_completo: string; telefono_whatsapp: string }
}

export interface ClienteConDias extends Cliente {
  dias_restantes: number | null
  precio_mensual_total: number
  suscripciones_activas?: Pick<SuscripcionActiva, 'precio_pactado_mensual'>[]
}

export interface DashboardData {
  cortesPendientes: (SuscripcionActiva & {
    clientes: Cliente
    cuentas_maestras: CuentaMaestra
  })[]
  cuentasRenovar48h: CuentaMaestra[]
  saldosCriticos: ClienteConDias[]
  slotsLibres: { cuenta: CuentaMaestra; libres: number }[]
  totalSaldoClientes: number
  costoOperativoMensual: number
  ingresosMensuales: number
}
