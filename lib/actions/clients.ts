'use server'

import { revalidatePath } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/admin'
import { logAdminAction } from '@/lib/audit'
import { requireRole } from '@/lib/auth/permissions'
import { EstadoCliente } from '@/lib/types'
import {
  clienteSchema,
  clienteUpdateSchema,
  addFundsSchema,
  firstError,
} from '@/lib/validation/schemas'

export async function addCliente(input: {
  nombre_completo: string
  telefono_whatsapp: string
  dia_pago?: number | null
}) {
  const result = clienteSchema.safeParse(input)
  if (!result.success) return { error: firstError(result) }

  const supabase = createAdminClient()
  const { data: nuevo, error } = await supabase
    .from('clientes')
    .insert({
      nombre_completo: result.data.nombre_completo,
      telefono_whatsapp: result.data.telefono_whatsapp,
      saldo_actual: 0,
      estado: 'Activo' as EstadoCliente,
      dia_pago: result.data.dia_pago ?? null,
    })
    .select('id')
    .single()

  if (error) {
    if (error.code === '23505') {
      return { error: 'Ya existe un cliente con ese número de WhatsApp' }
    }
    return { error: error.message }
  }

  await logAdminAction({
    action: 'cliente_creado',
    target_type: 'cliente',
    target_id: nuevo.id,
    description: `Creó al cliente "${result.data.nombre_completo}"`,
    metadata: { telefono: result.data.telefono_whatsapp },
  })

  revalidatePath('/clientes')
  revalidatePath('/inventario')
  return { error: null, id: nuevo.id }
}

export async function addFunds(input: {
  cliente_id: string
  monto: number
  referencia_bancaria?: string
  notas?: string
}) {
  const result = addFundsSchema.safeParse(input)
  if (!result.success) return { error: firstError(result) }
  const { cliente_id, monto, referencia_bancaria, notas } = result.data

  const supabase = createAdminClient()

  const { data: cliente, error: fetchError } = await supabase
    .from('clientes')
    .select('saldo_actual, estado, nombre_completo')
    .eq('id', cliente_id)
    .single()

  if (fetchError || !cliente) return { error: 'Cliente no encontrado' }

  const nuevoSaldo = Number(cliente.saldo_actual) + monto

  const { error: txError } = await supabase.from('transacciones').insert({
    cliente_id,
    tipo_movimiento: 'Recarga',
    monto,
    referencia_bancaria: referencia_bancaria || null,
    notas: notas || null,
  })
  if (txError) return { error: txError.message }

  const { error: updateError } = await supabase
    .from('clientes')
    .update({
      saldo_actual: nuevoSaldo,
      estado: 'Activo' as EstadoCliente,
    })
    .eq('id', cliente_id)

  if (updateError) return { error: updateError.message }

  await logAdminAction({
    action: 'recarga_aprobada',
    target_type: 'cliente',
    target_id: cliente_id,
    description: `Recarga directa de RD$${monto.toLocaleString()} a ${cliente.nombre_completo}`,
    metadata: { monto, referencia: referencia_bancaria, nuevo_saldo: nuevoSaldo },
  })

  revalidatePath('/')
  revalidatePath('/clientes')
  revalidatePath(`/clientes/${cliente_id}`)
  return { error: null }
}

export async function updateClienteEstado(
  clienteId: string,
  estado: EstadoCliente,
) {
  const supabase = createAdminClient()
  const { error } = await supabase
    .from('clientes')
    .update({ estado })
    .eq('id', clienteId)
  if (error) return { error: error.message }
  revalidatePath('/')
  revalidatePath('/clientes')
  revalidatePath(`/clientes/${clienteId}`)
  return { error: null }
}

export async function updateCliente(
  id: string,
  input: {
    nombre_completo?: string
    telefono_whatsapp?: string
    estado?: EstadoCliente
    dia_pago?: number | null
  },
) {
  const result = clienteUpdateSchema.safeParse(input)
  if (!result.success) return { error: firstError(result) }

  const supabase = createAdminClient()

  const { data: anterior } = await supabase
    .from('clientes')
    .select('nombre_completo, telefono_whatsapp, estado, dia_pago')
    .eq('id', id)
    .single()

  const { error } = await supabase
    .from('clientes')
    .update(result.data)
    .eq('id', id)

  if (error) {
    if (error.code === '23505') {
      return { error: 'Ya existe un cliente con ese número de WhatsApp' }
    }
    return { error: error.message }
  }

  await logAdminAction({
    action: 'cliente_editado',
    target_type: 'cliente',
    target_id: id,
    description: `Editó el cliente "${result.data.nombre_completo ?? anterior?.nombre_completo}"`,
    metadata: { antes: anterior, despues: result.data },
  })

  revalidatePath('/')
  revalidatePath('/clientes')
  revalidatePath(`/clientes/${id}`)
  return { error: null }
}

export async function deleteCliente(id: string) {
  try {
    await requireRole('admin')
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'No autorizado' }
  }

  const supabase = createAdminClient()

  const { data: cliente } = await supabase
    .from('clientes')
    .select('nombre_completo')
    .eq('id', id)
    .single()

  const [{ count: subsCount }, { count: txCount }] = await Promise.all([
    supabase
      .from('suscripciones_activas')
      .select('*', { count: 'exact', head: true })
      .eq('cliente_id', id),
    supabase
      .from('transacciones')
      .select('*', { count: 'exact', head: true })
      .eq('cliente_id', id),
  ])

  if ((subsCount ?? 0) > 0 || (txCount ?? 0) > 0) {
    return {
      error:
        'No se puede eliminar: el cliente tiene historial (suscripciones o transacciones). Marca su estado como "Inactivo" para preservar la auditoría.',
    }
  }

  const { error } = await supabase.from('clientes').delete().eq('id', id)
  if (error) return { error: error.message }

  await logAdminAction({
    action: 'cliente_eliminado',
    target_type: 'cliente',
    target_id: id,
    description: `Eliminó al cliente "${cliente?.nombre_completo ?? id}"`,
  })

  revalidatePath('/')
  revalidatePath('/clientes')
  return { error: null }
}
