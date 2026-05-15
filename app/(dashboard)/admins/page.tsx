import { redirect } from 'next/navigation'
import { createAdminClient } from '@/lib/supabase/admin'
import { getCurrentAdminUser } from '@/lib/auth/permissions'
import { AdminUser } from '@/lib/types'
import { AdminsList } from '@/components/admins/admins-list'
import { AddAdminDialog } from '@/components/admins/add-admin-dialog'

export const revalidate = 0

export default async function AdminsPage() {
  const current = await getCurrentAdminUser()
  if (!current || current.role !== 'owner') {
    redirect('/')
  }

  const supabase = createAdminClient()
  const { data } = await supabase
    .from('admin_users')
    .select('*')
    .order('created_at', { ascending: true })

  const admins = (data ?? []) as AdminUser[]

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto pb-12">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-foreground">Administradores</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Gestiona quién tiene acceso al sistema y qué puede hacer.
          </p>
        </div>
        <AddAdminDialog />
      </div>

      <AdminsList admins={admins} currentAdminId={current.id} />
    </div>
  )
}
