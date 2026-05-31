import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { calcularDiasRestantes } from '@/lib/utils'
import {
  ClienteConDias,
  CuentaMaestra,
  SuscripcionActiva,
  Cliente,
  RecargaPendiente,
} from '@/lib/types'
import { KpiStrip } from '@/components/dashboard/kpi-strip'
import { RedZone } from '@/components/dashboard/red-zone'
import { YellowZone } from '@/components/dashboard/yellow-zone'
import { GreenZone } from '@/components/dashboard/green-zone'

export const revalidate = 0

export type ClienteRecordatorio = {
  id: string
  nombre_completo: string
  telefono_whatsapp: string
  dia_pago: number | null
  servicios: string[]
}

export default async function DashboardPage() {
  const supabase = await createClient()
  const adminSupabase = createAdminClient()
  const hoy = new Date()
  const en48h = new Date(hoy.getTime() + 48 * 60 * 60 * 1000).toISOString().split('T')[0]
  const primerDiaMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1).toISOString()

  const [
    cortesRes,
    cuentasRenovarRes,
    clientesRes,
    cuentasRes,
    subsActivasRes,
    consumosMesRes,
    recargasRes,
    clientesRecordatorioRes,
  ] = await Promise.all([
    supabase
      .from('suscripciones_activas')
      .select('*, clientes(*), cuentas_maestras(*)')
      .eq('estado_suscripcion', 'Suspendida')
      .is('corte_manual_at', null),
    supabase
      .from('cuentas_maestras')
      .select('*')
      .lte('fecha_proxima_renovacion', en48h)
      .order('fecha_proxima_renovacion'),
    supabase
      .from('clientes')
      .select('*, suscripciones_activas(precio_pactado_mensual, estado_suscripcion)'),
    supabase.from('cuentas_maestras').select('*'),
    supabase
      .from('suscripciones_activas')
      .select('precio_pactado_mensual')
      .eq('estado_suscripcion', 'Activa'),
    supabase
      .from('transacciones')
      .select('monto')
      .eq('tipo_movimiento', 'Consumo_Servicio')
      .gte('fecha_movimiento', primerDiaMes),
    supabase
      .from('recargas_pendientes')
      .select('*, clientes(nombre_completo, telefono_whatsapp)')
      .eq('estado', 'Pendiente')
      .order('created_at', { ascending: false }),
    // Traer todos los clientes activos con suscripciones para los recordatorios
    adminSupabase
      .from('clientes')
      .select(`
        id,
        nombre_completo,
        telefono_whatsapp,
        dia_pago,
        suscripciones_activas(
          estado_suscripcion,
          cuentas_maestras(proveedor)
        )
      `)
      .eq('estado', 'Activo')
      .not('dia_pago', 'is', null)
      .order('nombre_completo'),
  ])

  const cortes = (cortesRes.data ?? []) as (SuscripcionActiva & {
    clientes: Cliente
    cuentas_maestras: CuentaMaestra
  })[]

  const renovaciones = (cuentasRenovarRes.data ?? []).map(c => {
    const diffMs = new Date(c.fecha_proxima_renovacion).getTime() - hoy.getTime()
    const dias = Math.max(Math.ceil(diffMs / (1000 * 60 * 60 * 24)), 0)
    return { ...c, dias }
  })

  const clientes = (clientesRes.data ?? []) as (Cliente & {
    suscripciones_activas: { precio_pactado_mensual: number; estado_suscripcion: string }[]
  })[]

  const saldosCriticos: ClienteConDias[] = clientes
    .filter(c => c.estado === 'Activo')
    .map(c => {
      const precioMensual = (c.suscripciones_activas ?? [])
        .filter(s => s.estado_suscripcion === 'Activa')
        .reduce((sum, s) => sum + Number(s.precio_pactado_mensual), 0)
      const dias = calcularDiasRestantes(Number(c.saldo_actual), precioMensual)
      return {
        ...c,
        dias_restantes: dias,
        precio_mensual_total: precioMensual,
      }
    })
    .filter(c => c.dias_restantes !== null && c.dias_restantes <= 5)
    .sort((a, b) => (a.dias_restantes ?? 0) - (b.dias_restantes ?? 0))

  const cuentas = (cuentasRes.data ?? []) as CuentaMaestra[]
  const slotsTotales = cuentas.reduce((s, c) => s + c.capacidad_total, 0)
  const slotsOcupados = cuentas.reduce((s, c) => s + c.slots_ocupados, 0)
  const slotsLibres = slotsTotales - slotsOcupados

  const capitalOperativo = clientes.reduce((s, c) => s + Number(c.saldo_actual), 0)
  const ingresosMensuales = (subsActivasRes.data ?? []).reduce(
    (s, sub) => s + Number(sub.precio_pactado_mensual),
    0
  )
  const costoOperativoMensual = cuentas.reduce(
    (s, c) => s + Number(c.costo_operativo_mensual),
    0
  )
  const margenMensual = ingresosMensuales - costoOperativoMensual

  const cobradoMes = Math.abs(
    (consumosMesRes.data ?? []).reduce((s, t) => s + Number(t.monto), 0)
  )

  const clientesActivos = clientes.filter(c => c.estado === 'Activo').length
  const clientesMorosos = clientes.filter(c => c.estado === 'Moroso').length

  const recargasPendientes = (recargasRes.data ?? []) as RecargaPendiente[]

  // Procesar clientes para recordatorios (Supabase devuelve cuentas_maestras como array)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const clientesRecordatorio: ClienteRecordatorio[] = ((clientesRecordatorioRes.data ?? []) as any[]).map(c => ({
    id: c.id as string,
    nombre_completo: c.nombre_completo as string,
    telefono_whatsapp: c.telefono_whatsapp as string,
    dia_pago: c.dia_pago as number | null,
    servicios: ((c.suscripciones_activas ?? []) as { estado_suscripcion: string; cuentas_maestras: { proveedor: string }[] | { proveedor: string } | null }[])
      .filter(s => s.estado_suscripcion === 'Activa')
      .flatMap(s => {
        const cm = s.cuentas_maestras
        if (!cm) return []
        if (Array.isArray(cm)) return cm.map((x: { proveedor: string }) => x.proveedor)
        return [cm.proveedor]
      })
      .filter((v: string, i: number, a: string[]) => a.indexOf(v) === i),
  }))

  const hour = hoy.getHours()
  const saludo = hour < 12 ? 'Buenos días' : hour < 19 ? 'Buenas tardes' : 'Buenas noches'
  const fecha = hoy.toLocaleDateString('es-DO', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })

  return (
    <div className="p-6 space-y-8 max-w-5xl mx-auto pb-12">
      {/* Header */}
      <div>
        <h1 className="text-foreground">{saludo}, Admin</h1>
        <p className="text-sm text-muted-foreground capitalize mt-0.5">{fecha}</p>
      </div>

      <KpiStrip
        capitalOperativo={capitalOperativo}
        ingresosMensuales={ingresosMensuales}
        margenMensual={margenMensual}
      />

      <RedZone cortes={cortes} renovaciones={renovaciones} />
      <YellowZone
        saldosCriticos={saldosCriticos}
        recargasPendientes={recargasPendientes}
        clientesRecordatorio={clientesRecordatorio}
      />
      <GreenZone
        slotsLibres={slotsLibres}
        slotsTotales={slotsTotales}
        clientesActivos={clientesActivos}
        clientesMorosos={clientesMorosos}
        cobradoMes={cobradoMes}
      />
    </div>
  )
}
