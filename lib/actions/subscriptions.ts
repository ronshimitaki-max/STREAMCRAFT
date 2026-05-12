'use server'

import { revalidatePath } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/admin'

export async function assignSlot(data: {
  cliente_id: string
  cuenta_id: string
  nombre_perfil: string
  pin_perfil?: string
  precio_pactado_mensual: number
}) {
  const supabase = createAdminClient()

  const { data: cuenta, error: cuentaError } = await supabase
    .from('cuentas_maestras')
    .select('capacidad_total, slots_ocupados')
    .eq('id', data.cuenta_id)
    .single()

  if (cuentaError || !cuenta) return { error: 'Cuenta maestra no encontrada' }

  if (cuenta.slots_ocupados >= cuenta.capacidad_total) {
    return { error: 'Esta cuenta no tiene slots disponibles' }
  }

  const { error } = await supabase.from('suscripciones_activas').insert({
    cliente_id: data.cliente_id,
    cuenta_id: data.cuenta_id,
    nombre_perfil: data.nombre_perfil.trim(),
    pin_perfil: data.pin_perfil?.trim() ?? null,
    precio_pactado_mensual: data.precio_pactado_mensual,
    fecha_proximo_cobro: new Date().toISOString().split('T')[0],
    estado_suscripcion: 'Activa',
    corte_manual_at: null,
  })

  if (error) return { error: error.message }

  revalidatePath('/')
  revalidatePath('/inventario')
  revalidatePath('/clientes')
  return { error: null }
}

export async function cancelSubscription(suscripcionId: string) {
  const supabase = createAdminClient()
  const { error } = await supabase
    .from('suscripciones_activas')
    .update({ estado_suscripcion: 'Suspendida' })
    .eq('id', suscripcionId)
  if (error) return { error: error.message }
  revalidatePath('/')
  revalidatePath('/inventario')
  return { error: null }
}

export async function confirmManualCut(suscripcionId: string) {
  const supabase = createAdminClient()
  const { error } = await supabase
    .from('suscripciones_activas')
    .update({ corte_manual_at: new Date().toISOString() })
    .eq('id', suscripcionId)
  if (error) return { error: error.message }
  revalidatePath('/')
  return { error: null }
}

export async function reactivateSubscription(suscripcionId: string) {
  const supabase = createAdminClient()

  const { data: sub, error: fetchError } = await supabase
    .from('suscripciones_activas')
    .select('cliente_id, precio_pactado_mensual')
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

  revalidatePath('/')
  revalidatePath('/clientes')
  return { error: null }
}
