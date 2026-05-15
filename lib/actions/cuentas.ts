'use server'

import { revalidatePath } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/admin'
import { encrypt, decrypt, isEncrypted } from '@/lib/crypto'
import { logAdminAction } from '@/lib/audit'
import { requireRole } from '@/lib/auth/permissions'
import {
  cuentaSchema,
  cuentaUpdateSchema,
  firstError,
} from '@/lib/validation/schemas'

export async function addCuenta(input: {
  proveedor: string
  correo_acceso: string
  password_acceso: string
  capacidad_total: number
  costo_operativo_mensual: number
  fecha_proxima_renovacion: string
}) {
  const result = cuentaSchema.safeParse(input)
  if (!result.success) return { error: firstError(result) }
  const data = result.data

  const supabase = createAdminClient()
  const { data: nueva, error } = await supabase
    .from('cuentas_maestras')
    .insert({
      proveedor: data.proveedor,
      correo_acceso: data.correo_acceso,
      password_acceso: encrypt(data.password_acceso),
      capacidad_total: data.capacidad_total,
      slots_ocupados: 0,
      costo_operativo_mensual: data.costo_operativo_mensual,
      fecha_proxima_renovacion: data.fecha_proxima_renovacion,
    })
    .select('id')
    .single()

  if (error) return { error: error.message }

  await logAdminAction({
    action: 'cuenta_creada',
    target_type: 'cuenta',
    target_id: nueva.id,
    description: `Creó cuenta de ${data.proveedor} (${data.capacidad_total} slots)`,
    metadata: {
      proveedor: data.proveedor,
      correo: data.correo_acceso,
      capacidad: data.capacidad_total,
      costo: data.costo_operativo_mensual,
    },
  })

  revalidatePath('/inventario')
  return { error: null }
}

export async function updateCuenta(
  id: string,
  input: {
    proveedor?: string
    correo_acceso?: string
    password_acceso?: string
    capacidad_total?: number
    costo_operativo_mensual?: number
    fecha_proxima_renovacion?: string
  },
) {
  const result = cuentaUpdateSchema.safeParse(input)
  if (!result.success) return { error: firstError(result) }

  const supabase = createAdminClient()

  const { data: anterior } = await supabase
    .from('cuentas_maestras')
    .select('proveedor, correo_acceso, capacidad_total, costo_operativo_mensual')
    .eq('id', id)
    .single()

  const payload: Record<string, unknown> = { ...result.data }
  if (result.data.password_acceso !== undefined) {
    payload.password_acceso = encrypt(result.data.password_acceso)
  }
  const { error } = await supabase
    .from('cuentas_maestras')
    .update(payload)
    .eq('id', id)
  if (error) return { error: error.message }

  const passwordChanged = result.data.password_acceso !== undefined
  await logAdminAction({
    action: 'cuenta_editada',
    target_type: 'cuenta',
    target_id: id,
    description: `Editó cuenta de ${anterior?.proveedor ?? id}${passwordChanged ? ' (contraseña actualizada)' : ''}`,
    metadata: {
      antes: anterior,
      despues: { ...result.data, password_acceso: passwordChanged ? '[cambiada]' : undefined },
    },
  })

  revalidatePath('/inventario')
  revalidatePath('/')
  return { error: null }
}

export async function deleteCuenta(id: string) {
  try {
    await requireRole('owner')
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'No autorizado' }
  }

  const supabase = createAdminClient()

  const { data: cuenta } = await supabase
    .from('cuentas_maestras')
    .select('proveedor, correo_acceso')
    .eq('id', id)
    .single()

  const { data: subs } = await supabase
    .from('suscripciones_activas')
    .select('id')
    .eq('cuenta_id', id)
    .eq('estado_suscripcion', 'Activa')

  if (subs && subs.length > 0) {
    return { error: 'No se puede eliminar: tiene suscripciones activas' }
  }

  const { error } = await supabase.from('cuentas_maestras').delete().eq('id', id)
  if (error) return { error: error.message }

  await logAdminAction({
    action: 'cuenta_eliminada',
    target_type: 'cuenta',
    target_id: id,
    description: `Eliminó cuenta de ${cuenta?.proveedor ?? id}`,
    metadata: { correo: cuenta?.correo_acceso },
  })

  revalidatePath('/inventario')
  return { error: null }
}

export async function revealPassword(cuentaId: string) {
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from('cuentas_maestras')
    .select('password_acceso, proveedor')
    .eq('id', cuentaId)
    .single()

  if (error || !data) {
    return { error: error?.message ?? 'Cuenta no encontrada', password: null }
  }

  try {
    const password = decrypt(data.password_acceso)
    await logAdminAction({
      action: 'password_revelada',
      target_type: 'cuenta',
      target_id: cuentaId,
      description: `Reveló contraseña de ${data.proveedor}`,
    })
    return { error: null, password }
  } catch (e) {
    return {
      error: e instanceof Error ? e.message : 'Error al descifrar',
      password: null,
    }
  }
}

export async function migrateAllPasswords() {
  const supabase = createAdminClient()
  const { data: cuentas, error } = await supabase
    .from('cuentas_maestras')
    .select('id, password_acceso')

  if (error) return { error: error.message, migrated: 0, skipped: 0 }

  let migrated = 0
  let skipped = 0
  let errors = 0

  for (const c of cuentas ?? []) {
    if (isEncrypted(c.password_acceso)) {
      skipped++
      continue
    }
    const { error: updateError } = await supabase
      .from('cuentas_maestras')
      .update({ password_acceso: encrypt(c.password_acceso) })
      .eq('id', c.id)
    if (updateError) {
      errors++
    } else {
      migrated++
    }
  }

  revalidatePath('/inventario')
  return { error: null, migrated, skipped, errors }
}
