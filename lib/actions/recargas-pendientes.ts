'use server'

import { revalidatePath } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/admin'
import { logAdminAction } from '@/lib/audit'
import {
  crearRecargaPendienteSchema,
  rechazarRecargaSchema,
  firstError,
} from '@/lib/validation/schemas'
import { EstadoCliente } from '@/lib/types'

export async function crearRecargaPendiente(input: {
  cliente_id: string
  monto: number
  referencia_bancaria?: string
  notas?: string
}) {
  const result = crearRecargaPendienteSchema.safeParse(input)
  if (!result.success) return { error: firstError(result) }
  const data = result.data

  const supabase = createAdminClient()

  const { data: cliente } = await supabase
    .from('clientes')
    .select('nombre_completo')
    .eq('id', data.cliente_id)
    .single()

  const { data: nueva, error } = await supabase
    .from('recargas_pendientes')
    .insert({
      cliente_id: data.cliente_id,
      monto: data.monto,
      referencia_bancaria: data.referencia_bancaria || null,
      notas: data.notas || null,
      estado: 'Pendiente',
    })
    .select('id')
    .single()

  if (error) return { error: error.message }

  await logAdminAction({
    action: 'recarga_pendiente_creada',
    target_type: 'recarga_pendiente',
    target_id: nueva.id,
    description: `Registró recarga pendiente de RD$${data.monto.toLocaleString()} para ${cliente?.nombre_completo ?? '?'}`,
    metadata: { monto: data.monto, referencia: data.referencia_bancaria },
  })

  revalidatePath('/')
  revalidatePath('/clientes')
  revalidatePath(`/clientes/${data.cliente_id}`)
  return { error: null }
}

export async function aprobarRecargaPendiente(id: string) {
  const supabase = createAdminClient()

  const { data: pendiente, error: fetchError } = await supabase
    .from('recargas_pendientes')
    .select('*, clientes(nombre_completo)')
    .eq('id', id)
    .single()

  if (fetchError || !pendiente) {
    return { error: 'Recarga pendiente no encontrada' }
  }

  if (pendiente.estado !== 'Pendiente') {
    return { error: `Esta recarga ya fue ${pendiente.estado.toLowerCase()}` }
  }

  const { data: cliente, error: clienteError } = await supabase
    .from('clientes')
    .select('saldo_actual')
    .eq('id', pendiente.cliente_id)
    .single()

  if (clienteError || !cliente) {
    return { error: 'Cliente no encontrado' }
  }

  const nuevoSaldo = Number(cliente.saldo_actual) + Number(pendiente.monto)

  const { error: txError } = await supabase.from('transacciones').insert({
    cliente_id: pendiente.cliente_id,
    tipo_movimiento: 'Recarga',
    monto: pendiente.monto,
    referencia_bancaria: pendiente.referencia_bancaria,
    notas: pendiente.notas
      ? `${pendiente.notas} (recarga aprobada ${id.slice(0, 8)})`
      : `Recarga aprobada (${id.slice(0, 8)})`,
  })
  if (txError) return { error: txError.message }

  const { error: updateError } = await supabase
    .from('clientes')
    .update({
      saldo_actual: nuevoSaldo,
      estado: 'Activo' as EstadoCliente,
    })
    .eq('id', pendiente.cliente_id)

  if (updateError) return { error: updateError.message }

  const { error: pendError } = await supabase
    .from('recargas_pendientes')
    .update({
      estado: 'Aprobada',
      validated_at: new Date().toISOString(),
    })
    .eq('id', id)

  if (pendError) return { error: pendError.message }

  const nombreCliente =
    (pendiente as { clientes?: { nombre_completo: string } }).clientes?.nombre_completo ?? '?'
  await logAdminAction({
    action: 'recarga_aprobada',
    target_type: 'recarga_pendiente',
    target_id: id,
    description: `Aprobó recarga pendiente de RD$${Number(pendiente.monto).toLocaleString()} para ${nombreCliente}`,
    metadata: { monto: Number(pendiente.monto), nuevo_saldo: nuevoSaldo },
  })

  revalidatePath('/')
  revalidatePath('/clientes')
  revalidatePath('/transacciones')
  revalidatePath(`/clientes/${pendiente.cliente_id}`)
  return { error: null, monto: Number(pendiente.monto) }
}

export async function rechazarRecargaPendiente(input: {
  id: string
  motivo?: string
}) {
  const result = rechazarRecargaSchema.safeParse(input)
  if (!result.success) return { error: firstError(result) }

  const supabase = createAdminClient()

  const { data: pendiente } = await supabase
    .from('recargas_pendientes')
    .select('monto, clientes(nombre_completo)')
    .eq('id', result.data.id)
    .single()

  const { error } = await supabase
    .from('recargas_pendientes')
    .update({
      estado: 'Rechazada',
      motivo_rechazo: result.data.motivo || null,
      validated_at: new Date().toISOString(),
    })
    .eq('id', result.data.id)
    .eq('estado', 'Pendiente')

  if (error) return { error: error.message }

  const nombreCliente =
    (pendiente as { clientes?: { nombre_completo: string } } | null)?.clientes
      ?.nombre_completo ?? '?'
  await logAdminAction({
    action: 'recarga_rechazada',
    target_type: 'recarga_pendiente',
    target_id: result.data.id,
    description: `Rechazó recarga de RD$${Number(pendiente?.monto ?? 0).toLocaleString()} de ${nombreCliente}`,
    metadata: { motivo: result.data.motivo },
  })

  revalidatePath('/')
  return { error: null }
}
