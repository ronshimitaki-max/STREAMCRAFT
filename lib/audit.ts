import 'server-only'

import { createClient as createServerClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { AdminActionType } from '@/lib/types'

/**
 * Registra una acción del admin en el log de auditoría.
 * Nunca lanza excepciones — si falla, solo se logea en consola del servidor.
 * Esto garantiza que un fallo de auditoría no rompe la operación principal.
 */
export async function logAdminAction(params: {
  action: AdminActionType
  target_type?: string | null
  target_id?: string | null
  description: string
  metadata?: Record<string, unknown> | null
}): Promise<void> {
  try {
    let adminId: string | null = null
    let adminEmail: string | null = null

    try {
      const supabase = await createServerClient()
      const { data: { user } } = await supabase.auth.getUser()
      adminId = user?.id ?? null
      adminEmail = user?.email ?? null
    } catch {
      // En contextos sin cookies (ej. cron job), user queda null
    }

    const admin = createAdminClient()
    await admin.from('admin_actions').insert({
      admin_id: adminId,
      admin_email: adminEmail ?? 'system',
      action: params.action,
      target_type: params.target_type ?? null,
      target_id: params.target_id ?? null,
      description: params.description,
      metadata: params.metadata ?? null,
    })
  } catch (e) {
    console.error('[audit] Failed to log action:', e)
  }
}
