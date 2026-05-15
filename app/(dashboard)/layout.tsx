import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Sidebar } from '@/components/sidebar'
import { getCurrentAdminUser } from '@/lib/auth/permissions'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // Valida que el user esté en admin_users y activo
  const adminUser = await getCurrentAdminUser()
  if (!adminUser) {
    // Existe en Auth pero no en admin_users (o inactivo) → cerrar sesión
    await supabase.auth.signOut()
    redirect('/login?error=unauthorized')
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background text-foreground">
      <Sidebar role={adminUser.role} />
      <div className="flex-1 overflow-hidden min-w-0">
        <div className="h-full overflow-auto">{children}</div>
      </div>
    </div>
  )
}
