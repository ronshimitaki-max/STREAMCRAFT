'use server'

import { revalidatePath } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/admin'
import { requireRole } from '@/lib/auth/permissions'
import { addAdminSchema, firstError } from '@/lib/validation/schemas'
import { AdminRole } from '@/lib/types'

export async function addAdmin(input: {
  email: string
  nombre: string
  password: string
  role: 'admin' | 'operator'
}) {
  try {
    await requireRole('owner')
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'No autorizado' }
  }

  const result = addAdminSchema.safeParse(input)
  if (!result.success) return { error: firstError(result) }
  const data = result.data

  const supabase = createAdminClient()

  // 1. Crear el user en Supabase Auth (con email confirmado de una)
  const { data: authData, error: authError } = await supabase.auth.admin.createUser({
    email: data.email,
    password: data.password,
    email_confirm: true,
  })

  if (authError || !authData.user) {
    return { error: authError?.message ?? 'No se pudo crear el usuario' }
  }

  // 2. Insertar en admin_users
  const { error: dbError } = await supabase.from('admin_users').insert({
    auth_user_id: authData.user.id,
    email: data.email,
    nombre: data.nombre,
    role: data.role,
    active: true,
  })

  if (dbError) {
    // Rollback del user de Auth si la inserción falla
    await supabase.auth.admin.deleteUser(authData.user.id).catch(() => {})
    return { error: dbError.message }
  }

  revalidatePath('/admins')
  return { error: null }
}

export async function updateAdminRole(adminId: string, newRole: AdminRole) {
  try {
    await requireRole('owner')
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'No autorizado' }
  }

  const supabase = createAdminClient()
  const { error } = await supabase
    .from('admin_users')
    .update({ role: newRole, updated_at: new Date().toISOString() })
    .eq('id', adminId)

  if (error) return { error: error.message }
  revalidatePath('/admins')
  return { error: null }
}

export async function setAdminActive(adminId: string, active: boolean) {
  try {
    await requireRole('owner')
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'No autorizado' }
  }

  const supabase = createAdminClient()
  const { error } = await supabase
    .from('admin_users')
    .update({ active, updated_at: new Date().toISOString() })
    .eq('id', adminId)

  if (error) return { error: error.message }
  revalidatePath('/admins')
  return { error: null }
}
