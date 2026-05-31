import { createAdminClient } from '@/lib/supabase/admin'
import { ClientesList } from '@/components/clientes/clientes-list'
import { AddClienteDialog } from '@/components/clientes/add-cliente-dialog'

export const revalidate = 0

export default async function ClientesPage() {
  const supabase = createAdminClient()

  const { data: clientes, error } = await supabase
    .from('clientes')
    .select(`
      *,
      suscripciones_activas(
        id,
        fecha_proximo_cobro,
        estado_suscripcion,
        cuentas_maestras(id, proveedor)
      )
    `)
    .order('nombre_completo')
    .limit(1000)

  if (error) console.error('[ClientesPage]', error.message)

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto pb-12">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-foreground">Billetera & Clientes</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {clientes?.length ?? 0} cliente{(clientes?.length ?? 0) !== 1 ? 's' : ''} registrado
            {(clientes?.length ?? 0) !== 1 ? 's' : ''}
          </p>
        </div>
        <AddClienteDialog />
      </div>

      <ClientesList clientes={clientes ?? []} />
    </div>
  )
}
