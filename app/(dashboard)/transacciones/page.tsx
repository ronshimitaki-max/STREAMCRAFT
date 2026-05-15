import { createClient } from '@/lib/supabase/server'
import { Transaccion, TipoMovimiento } from '@/lib/types'
import { TransactionsSummary } from '@/components/transacciones/transactions-summary'
import { TransactionsFilters } from '@/components/transacciones/transactions-filters'
import { TransactionsList } from '@/components/transacciones/transactions-list'
import { TransactionsPagination } from '@/components/transacciones/transactions-pagination'
import { ExportCsvButton } from '@/components/transacciones/export-csv-button'

export const revalidate = 0

const PAGE_SIZE = 25
const VALID_TIPOS: TipoMovimiento[] = ['Recarga', 'Consumo_Servicio', 'Ajuste_Penalidad']

type FiltroOption = 'Todos' | TipoMovimiento

export default async function TransaccionesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; q?: string; tipo?: string }>
}) {
  const params = await searchParams
  const page = Math.max(1, parseInt(params.page ?? '1') || 1)
  const q = (params.q ?? '').trim()
  const tipo: FiltroOption = VALID_TIPOS.includes(params.tipo as TipoMovimiento)
    ? (params.tipo as TipoMovimiento)
    : 'Todos'

  const supabase = await createClient()
  const offset = (page - 1) * PAGE_SIZE

  // Query paginada con filtros
  let query = supabase
    .from('transacciones')
    .select(
      q
        ? '*, clientes!inner(nombre_completo)'
        : '*, clientes(nombre_completo)',
      { count: 'exact' },
    )
    .order('fecha_movimiento', { ascending: false })

  if (tipo !== 'Todos') {
    query = query.eq('tipo_movimiento', tipo)
  }

  if (q) {
    query = query.ilike('clientes.nombre_completo', `%${q}%`)
  }

  const { data, count } = await query.range(offset, offset + PAGE_SIZE - 1)

  // Totales globales (independientes de filtros/búsqueda)
  const [{ data: recargas }, { data: consumos }] = await Promise.all([
    supabase.from('transacciones').select('monto').eq('tipo_movimiento', 'Recarga'),
    supabase
      .from('transacciones')
      .select('monto')
      .eq('tipo_movimiento', 'Consumo_Servicio'),
  ])

  const totalRecargado = (recargas ?? []).reduce(
    (s, t) => s + Number(t.monto),
    0,
  )
  const totalConsumido = Math.abs(
    (consumos ?? []).reduce((s, t) => s + Number(t.monto), 0),
  )

  const transacciones = (data ?? []) as Transaccion[]
  const totalItems = count ?? 0
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE))

  const emptyMessage =
    q || tipo !== 'Todos'
      ? 'Sin movimientos para los filtros aplicados'
      : 'Sin transacciones registradas todavía'

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto pb-12">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-foreground">Libro Mayor</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Historial inmutable de todas las operaciones
          </p>
        </div>
        <ExportCsvButton />
      </div>

      <TransactionsSummary
        totalRecargado={totalRecargado}
        totalConsumido={totalConsumido}
      />

      <TransactionsFilters currentQuery={q} currentTipo={tipo} />

      <TransactionsList transacciones={transacciones} empty={emptyMessage} />

      <TransactionsPagination
        currentPage={page}
        totalPages={totalPages}
        totalItems={totalItems}
        pageSize={PAGE_SIZE}
      />
    </div>
  )
}
