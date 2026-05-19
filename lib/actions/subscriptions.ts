'use server'

import { revalidatePath } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/admin'
import { logAdminAction } from '@/lib/audit'
import { assignSlotSchema, firstError } from '@/lib/validation/schemas'

export async function assignSlot(input: {
  cliente_id: string
  cuenta_id: string
  nombre_perfil: string
  pin_perfil?: string
  precio_pactado_mensual: number
  fecha_proximo_cobro?: string
}) {
  const result = assignSlotSchema.safeParse(input)
  if (!result.success) return { error: firstError(result) }
  const data = result.data

  const supabase = createAdminClient()

  const { data: cuenta, error: cuentaError } = await supabase
    .from('cuentas_maestras')
    .select('capacidad_total, slots_ocupados, proveedor')
    .eq('id', data.cuenta_id)
    .single()

  if (cuentaError || !cuenta) return { error: 'Cuenta maestra no encontrada' }

  if (cuenta.slots_ocupados >= cuenta.capacidad_total) {
    return { error: 'Esta cuenta no tiene slots disponibles' }
  }

  const { data: cliente } = await supabase
    .from('clientes')
    .select('nombre_completo')
    .eq('id', data.cliente_id)
    .single()

  // Si el cliente ya tiene otras suscripciones activas, sincronizamos la fecha
  // con la más cercana. Si no tiene, usamos la fecha pasada o hoy + 30 días.
  let fechaCobro: string
  if (
    input.fecha_proximo_cobro &&
    /^\d{4}-\d{2}-\d{2}$/.test(input.fecha_proximo_cobro)
  ) {
    fechaCobro = input.fecha_proximo_cobro
  } else {
    const { data: otrasSubs } = await supabase
      .from('suscripciones_activas')
      .select('fecha_proximo_cobro')
      .eq('cliente_id', data.cliente_id)
      .eq('estado_suscripcion', 'Activa')
      .order('fecha_proximo_cobro')
      .limit(1)

    if (otrasSubs && otrasSubs.length > 0) {
      fechaCobro = otrasSubs[0].fecha_proximo_cobro
    } else {
      fechaCobro = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split('T')[0]
    }
  }

  const { data: nuevaSub, error } = await supabase
    .from('suscripciones_activas')
    .insert({
      cliente_id: data.cliente_id,
      cuenta_id: data.cuenta_id,
      nombre_perfil: data.nombre_perfil,
      pin_perfil: data.pin_perfil || null,
      precio_pactado_mensual: data.precio_pactado_mensual,
      fecha_proximo_cobro: fechaCobro,
      estado_suscripcion: 'Activa',
      corte_manual_at: null,
    })
    .select('id')
    .single()

  if (error) return { error: error.message }

  await logAdminAction({
    action: 'slot_asignado',
    target_type: 'suscripcion',
    target_id: nuevaSub.id,
    description: `Asignó slot de ${cuenta.proveedor} a ${cliente?.nombre_completo ?? data.cliente_id}`,
    metadata: {
      cliente_id: data.cliente_id,
      cuenta_id: data.cuenta_id,
      perfil: data.nombre_perfil,
      precio: data.precio_pactado_mensual,
    },
  })

  revalidatePath('/')
  revalidatePath('/inventario')
  revalidatePath('/clientes')
  return { error: null }
}

export async function cancelSubscription(suscripcionId: string) {
  const supabase = createAdminClient()

  const { data: sub } = await supabase
    .from('suscripciones_activas')
    .select('cliente_id, cuentas_maestras(proveedor), clientes(nombre_completo)')
    .eq('id', suscripcionId)
    .single()

  const { error } = await supabase
    .from('suscripciones_activas')
    .update({ estado_suscripcion: 'Suspendida' })
    .eq('id', suscripcionId)
  if (error) return { error: error.message }

  const cliente = (sub as { clientes?: { nombre_completo: string } } | null)?.clientes
  const cuenta = (sub as { cuentas_maestras?: { proveedor: string } } | null)?.cuentas_maestras
  await logAdminAction({
    action: 'suscripcion_suspendida',
    target_type: 'suscripcion',
    target_id: suscripcionId,
    description: `Suspendió suscripción a ${cuenta?.proveedor ?? '?'} de ${cliente?.nombre_completo ?? '?'}`,
  })

  revalidatePath('/')
  revalidatePath('/inventario')
  return { error: null }
}

export async function confirmManualCut(suscripcionId: string) {
  const supabase = createAdminClient()

  const { data: sub } = await supabase
    .from('suscripciones_activas')
    .select('cuentas_maestras(proveedor), clientes(nombre_completo)')
    .eq('id', suscripcionId)
    .single()

  const { error } = await supabase
    .from('suscripciones_activas')
    .update({ corte_manual_at: new Date().toISOString() })
    .eq('id', suscripcionId)
  if (error) return { error: error.message }

  const cliente = (sub as { clientes?: { nombre_completo: string } } | null)?.clientes
  const cuenta = (sub as { cuentas_maestras?: { proveedor: string } } | null)?.cuentas_maestras
  await logAdminAction({
    action: 'corte_confirmado',
    target_type: 'suscripcion',
    target_id: suscripcionId,
    description: `Confirmó corte manual de ${cuenta?.proveedor ?? '?'} para ${cliente?.nombre_completo ?? '?'}`,
  })

  revalidatePath('/')
  return { error: null }
}

export async function updateClientePaymentDate(
  clienteId: string,
  nuevaFecha: string,
) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(nuevaFecha)) {
    return { error: 'Formato de fecha inválido (YYYY-MM-DD)' }
  }

  const supabase = createAdminClient()

  const { data: cliente } = await supabase
    .from('clientes')
    .select('nombre_completo')
    .eq('id', clienteId)
    .single()

  if (!cliente) return { error: 'Cliente no encontrado' }

  // Actualiza TODAS las suscripciones activas del cliente
  const { error, count } = await supabase
    .from('suscripciones_activas')
    .update({ fecha_proximo_cobro: nuevaFecha }, { count: 'exact' })
    .eq('cliente_id', clienteId)
    .eq('estado_suscripcion', 'Activa')

  if (error) return { error: error.message }

  await logAdminAction({
    action: 'suscripcion_reactivada',
    target_type: 'cliente',
    target_id: clienteId,
    description: `Cambió fecha de cobro de ${cliente.nombre_completo} a ${nuevaFecha} (${count ?? 0} servicio${count !== 1 ? 's' : ''})`,
    metadata: { fecha_nueva: nuevaFecha, servicios_actualizados: count ?? 0 },
  })

  revalidatePath('/')
  revalidatePath('/clientes')
  revalidatePath(`/clientes/${clienteId}`)
  return { error: null, actualizadas: count ?? 0 }
}

export async function reactivateSubscription(suscripcionId: string) {
  const supabase = createAdminClient()

  const { data: sub, error: fetchError } = await supabase
    .from('suscripciones_activas')
    .select(
      'cliente_id, precio_pactado_mensual, cuentas_maestras(proveedor), clientes(nombre_completo)',
    )
    .eq('id', suscripcionId)
    .single()

  if (fetchError || !sub) return { error: 'Suscripción no encontrada' }

  const { data: cliente } = await supabase
    .from('clientes')
    .select('saldo_actual')
    .eq('id', sub.cliente_id)
    .single()

  if (!cliente || cliente.saldo_actual < sub.precio_pactado_mensual) {
    return { error: 'Saldo insuficiente para reactivar' }
  }

  const { error } = await supabase
    .from('suscripciones_activas')
    .update({
      estado_suscripcion: 'Activa',
      corte_manual_at: null,
      fecha_proximo_cobro: new Date().toISOString().split('T')[0],
    })
    .eq('id', suscripcionId)

  if (error) return { error: error.message }

  await supabase
    .from('clientes')
    .update({ estado: 'Activo' })
    .eq('id', sub.cliente_id)

  const subCli = (sub as unknown as { clientes?: { nombre_completo: string } | { nombre_completo: string }[] }).clientes
  const subCue = (sub as unknown as { cuentas_maestras?: { proveedor: string } | { proveedor: string }[] }).cuentas_maestras
  const clienteNombre = Array.isArray(subCli) ? subCli[0]?.nombre_completo : subCli?.nombre_completo
  const cuentaProveedor = Array.isArray(subCue) ? subCue[0]?.proveedor : subCue?.proveedor
  await logAdminAction({
    action: 'suscripcion_reactivada',
    target_type: 'suscripcion',
    target_id: suscripcionId,
    description: `Reactivó suscripción a ${cuentaProveedor ?? '?'} de ${clienteNombre ?? '?'}`,
  })

  revalidatePath('/')
  revalidatePath('/clientes')
  return { error: null }
}
