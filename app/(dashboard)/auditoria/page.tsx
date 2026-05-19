import { createClient } from '@/lib/supabase/server'
import { AdminAction, AdminActionType } from '@/lib/types'
import { AuditFilters } from '@/components/auditoria/audit-filters'
import { AuditList } from '@/components/auditoria/audit-list'
import { AuditPagination } from '@/components/auditoria/audit-pagination'

export const revalidate = 0

const PAGE_SIZE = 25
const VALID_ACTIONS: AdminActionType[] = [
  'cliente_creado',
  'cliente_editado',
  'cliente_eliminado',
  'recarga_aprobada',
  'recarga_pendiente_creada',
  'recarga_rechazada',
  'cuenta_creada',
  'cuenta_editada',
  'cuenta_eliminada',
  'slot_asignado',
  'suscripcion_suspendida',
  'suscripcion_reactivada',
  'corte_confirmado',
  'cobro_manual_ejecutado',
  'password_revelada',
  'admin_creado',
  'admin_editado',
  'admin_eliminado',
  'admin_desactivado',
  'admin_reactivado',
]

type FiltroAction = 'Todas' | AdminActionType

export default async function AuditoriaPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; q?: string; action?: string }>
}) {
  const params = await searchParams
  const page = Math.max(1, parseInt(params.page ?? '1') || 1)
  const q = (params.q ?? '').trim()
  const action: FiltroAction = VALID_ACTIONS.includes(params.action as AdminActionType)
    ? (params.action as AdminActionType)
    : 'Todas'

  const supabase = await createClient()
  const offset = (page - 1) * PAGE_SIZE

  let query = supabase
    .from('admin_actions')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })

  if (action !== 'Todas') query = query.eq('action', action)
  if (q) query = query.ilike('description', `%${q}%`)

  const { data, count } = await query.range(offset, offset + PAGE_SIZE - 1)

  const actions = (data ?? []) as AdminAction[]
  const totalItems = count ?? 0
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE))

  const empty =
    q || action !== 'Todas'
      ? 'Sin acciones para los filtros aplicados'
      : 'Sin acciones registradas todavía'

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto pb-12">
      <div>
        <h1 className="text-foreground">Auditoría</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Registro inmutable de todas las acciones del administrador
        </p>
      </div>

      <AuditFilters currentQuery={q} currentAction={action} />

      <AuditList actions={actions} empty={empty} />

      <AuditPagination
        currentPage={page}
        totalPages={totalPages}
        totalItems={totalItems}
        pageSize={PAGE_SIZE}
      />
    </div>
  )
}
