import 'server-only'

import { createClient as createServerClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { AdminRole, AdminUser } from '@/lib/types'

/**
 * Lee el AdminUser correspondiente al user de Supabase Auth en sesión.
 * Devuelve null si no hay sesión, o si el user no está en admin_users (o inactivo).
 */
export async function getCurrentAdminUser(): Promise<AdminUser | null> {
  try {
    const supabase = await createServerClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return null

    // Usamos admin client para bypassar RLS si hay configuración rara
    const admin = createAdminClient()
    const { data, error } = await admin
      .from('admin_users')
      .select('*')
      .eq('auth_user_id', user.id)
      .eq('active', true)
      .single()

    if (error || !data) return null
    return data as AdminUser
  } catch {
    return null
  }
}

const ROLE_RANK: Record<AdminRole, number> = {
  operator: 1,
  admin: 2,
  owner: 3,
}

/**
 * Devuelve true si `actual` cumple el mínimo de `required`.
 * Ejemplo: hasRole('owner', 'admin') → true (owner ≥ admin).
 */
export function hasRole(actual: AdminRole, required: AdminRole): boolean {
  return ROLE_RANK[actual] >= ROLE_RANK[required]
}

/**
 * Lanza un Error si el user actual no tiene el rol requerido.
 * Usar en Server Actions críticas como primera línea.
 */
export async function requireRole(required: AdminRole): Promise<AdminUser> {
  const user = await getCurrentAdminUser()
  if (!user) {
    throw new Error('No autorizado')
  }
  if (!hasRole(user.role, required)) {
    throw new Error(`Requiere rol "${required}" o superior`)
  }
  return user
}

/**
 * Helper para verificar permiso sin lanzar excepción.
 * Útil para mostrar/ocultar UI.
 */
export async function canDo(required: AdminRole): Promise<boolean> {
  const user = await getCurrentAdminUser()
  return user ? hasRole(user.role, required) : false
}
