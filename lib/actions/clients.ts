'use server'

import { revalidatePath } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/admin'
import { EstadoCliente } from '@/lib/types'

export async function addCliente(data: {
  nombre_completo: string
  telefono_whatsapp: string
}) {
  const supabase = createAdminClient()
  const { error } = await supabase.from('clientes').insert({
    nombre_completo: data.nombre_completo.trim(),
    telefono_whatsapp: data.telefono_whatsapp.trim(),
    saldo_actual: 0,
    estado: 'Activo' as EstadoCliente,
  })
  if (error) return { error: error.message }
  revalidatePath('/clientes')
  return { error: null }
}

export async function addFunds(data: {
  cliente_id: string
  monto: number
  referencia_bancaria?: string
  notas?: string
}) {
  if (data.monto <= 0) return { error: 'El monto debe ser mayor a 0' }

  const supabase = createAdminClient()

  const { data: cliente, error: fetchError } = await supabase
    .from('clientes')
    .select('saldo_actual, estado')
    .eq('id', data.cliente_id)
    .single()

  if (fetchError || !cliente) return { error: 'Cliente no encontrado' }

  const nuevoSaldo = Number(cliente.saldo_actual) + data.monto

  const { error: txError } = await supabase.from('transacciones').insert({
    cliente_id: data.cliente_id,
    tipo_movimiento: 'Recarga',
    monto: data.monto,
    referencia_bancaria: data.referencia_bancaria ?? null,
    notas: data.notas ?? null,
  })
  if (txError) return { error: txError.message }

  const { error: updateError } = await supabase
    .from('clientes')
    .update({
      saldo_actual: nuevoSaldo,
      estado: 'Activo' as EstadoCliente,
    })
    .eq('id', data.cliente_id)

  if (updateError) return { error: updateError.message }

  revalidatePath('/')
  revalidatePath('/clientes')
  return { error: null }
}

export async function updateClienteEstado(
  clienteId: string,
  estado: EstadoCliente
) {
  const supabase = createAdminClient()
  const { error } = await supabase
    .from('clientes')
    .update({ estado })
    .eq('id', clienteId)
  if (error) return { error: error.message }
  revalidatePath('/')
  revalidatePath('/clientes')
  return { error: null }
}
