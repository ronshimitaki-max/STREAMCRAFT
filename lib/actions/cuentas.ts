'use server'

import { revalidatePath } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/admin'

export async function addCuenta(data: {
  proveedor: string
  correo_acceso: string
  password_acceso: string
  capacidad_total: number
  costo_operativo_mensual: number
  fecha_proxima_renovacion: string
}) {
  const supabase = createAdminClient()
  const { error } = await supabase.from('cuentas_maestras').insert({
    proveedor: data.proveedor.trim(),
    correo_acceso: data.correo_acceso.trim(),
    password_acceso: data.password_acceso,
    capacidad_total: data.capacidad_total,
    slots_ocupados: 0,
    costo_operativo_mensual: data.costo_operativo_mensual,
    fecha_proxima_renovacion: data.fecha_proxima_renovacion,
  })
  if (error) return { error: error.message }
  revalidatePath('/inventario')
  return { error: null }
}

export async function updateCuenta(
  id: string,
  data: {
    proveedor?: string
    correo_acceso?: string
    password_acceso?: string
    capacidad_total?: number
    costo_operativo_mensual?: number
    fecha_proxima_renovacion?: string
  }
) {
  const supabase = createAdminClient()
  const { error } = await supabase
    .from('cuentas_maestras')
    .update(data)
    .eq('id', id)
  if (error) return { error: error.message }
  revalidatePath('/inventario')
  revalidatePath('/')
  return { error: null }
}

export async function deleteCuenta(id: string) {
  const supabase = createAdminClient()

  const { data: subs } = await supabase
    .from('suscripciones_activas')
    .select('id')
    .eq('cuenta_id', id)
    .eq('estado_suscripcion', 'Activa')

  if (subs && subs.length > 0) {
    return { error: 'No se puede eliminar: tiene suscripciones activas' }
  }

  const { error } = await supabase
    .from('cuentas_maestras')
    .delete()
    .eq('id', id)

  if (error) return { error: error.message }
  revalidatePath('/inventario')
  return { error: null }
}
