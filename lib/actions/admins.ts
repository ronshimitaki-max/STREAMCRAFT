'use server'

import { revalidatePath } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/admin'
import { requireRole, getCurrentAdminUser } from '@/lib/auth/permissions'
import { logAdminAction } from '@/lib/audit'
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

  const { data: authData, error: authError } = await supabase.auth.admin.createUser({
    email: data.email,
    password: data.password,
    email_confirm: true,
  })

  if (authError || !authData.user) {
    return { error: authError?.message ?? 'No se pudo crear el usuario' }
  }

  const { data: nuevoAdmin, error: dbError } = await supabase
    .from('admin_users')
    .insert({
      auth_user_id: authData.user.id,
      email: data.email,
      nombre: data.nombre,
      role: data.role,
      active: true,
    })
    .select('id')
    .single()

  if (dbError) {
    await supabase.auth.admin.deleteUser(authData.user.id).catch(() => {})
    return { error: dbError.message }
  }

  await logAdminAction({
    action: 'admin_creado',
    target_type: 'admin',
    target_id: nuevoAdmin.id,
    description: `Creó admin "${data.email}" con rol "${data.role}"`,
    metadata: { email: data.email, nombre: data.nombre, role: data.role },
  })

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

  const { data: anterior } = await supabase
    .from('admin_users')
    .select('email, role')
    .eq('id', adminId)
    .single()

  const { error } = await supabase
    .from('admin_users')
    .update({ role: newRole, updated_at: new Date().toISOString() })
    .eq('id', adminId)

  if (error) return { error: error.message }

  await logAdminAction({
    action: 'admin_editado',
    target_type: 'admin',
    target_id: adminId,
    description: `Cambió rol de ${anterior?.email ?? adminId}: ${anterior?.role ?? '?'} → ${newRole}`,
    metadata: { role_anterior: anterior?.role, role_nuevo: newRole },
  })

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

  const { data: target } = await supabase
    .from('admin_users')
    .select('email')
    .eq('id', adminId)
    .single()

  const { error } = await supabase
    .from('admin_users')
    .update({ active, updated_at: new Date().toISOString() })
    .eq('id', adminId)

  if (error) return { error: error.message }

  await logAdminAction({
    action: active ? 'admin_reactivado' : 'admin_desactivado',
    target_type: 'admin',
    target_id: adminId,
    description: active
      ? `Reactivó al admin ${target?.email ?? adminId}`
      : `Desactivó al admin ${target?.email ?? adminId}`,
  })

  revalidatePath('/admins')
  return { error: null }
}

export async function deleteAdmin(input: { adminId: string; confirmEmail: string }) {
  let actingAdmin
  try {
    actingAdmin = await requireRole('owner')
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'No autorizado' }
  }

  if (actingAdmin.id === input.adminId) {
    return { error: 'No puedes eliminarte a ti mismo' }
  }

  const supabase = createAdminClient()

  const { data: target, error: fetchError } = await supabase
    .from('admin_users')
    .select('auth_user_id, email, role')
    .eq('id', input.adminId)
    .single()

  if (fetchError || !target) {
    return { error: 'Admin no encontrado' }
  }

  // Verificación typing-confirmation (case-insensitive, trimmed)
  if (target.email.toLowerCase().trim() !== input.confirmEmail.toLowerCase().trim()) {
    return { error: 'El correo escrito no coincide con el del admin a eliminar' }
  }

  // No se puede eliminar al último owner activo
  if (target.role === 'owner') {
    const { count } = await supabase
      .from('admin_users')
      .select('*', { count: 'exact', head: true })
      .eq('role', 'owner')
      .eq('active', true)

    if ((count ?? 0) <= 1) {
      return {
        error:
          'No se puede eliminar al último owner activo. Promueve a otro admin a owner primero.',
      }
    }
  }

  // Borra de auth.users. Por ON DELETE CASCADE, admin_users también se elimina.
  // admin_actions queda con admin_id huérfano pero admin_email preservado para auditoría.
  const { error: authError } = await supabase.auth.admin.deleteUser(target.auth_user_id)

  if (authError) {
    return { error: authError.message }
  }

  await logAdminAction({
    action: 'admin_eliminado',
    target_type: 'admin',
    target_id: input.adminId,
    description: `Eliminó al admin "${target.email}" (era ${target.role})`,
    metadata: {
      email: target.email,
      role: target.role,
      auth_user_id: target.auth_user_id,
    },
  })

  revalidatePath('/admins')
  return { error: null }
}
