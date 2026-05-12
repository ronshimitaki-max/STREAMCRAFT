import { createClient } from '@/lib/supabase/server'
import { TransactionsView } from '@/components/transacciones/transactions-view'
import { Transaccion } from '@/lib/types'

export const revalidate = 0

export default async function TransaccionesPage() {
  const supabase = await createClient()

  const { data } = await supabase
    .from('transacciones')
    .select('*, clientes(nombre_completo)')
    .order('fecha_movimiento', { ascending: false })
    .limit(200)

  const transacciones = (data ?? []) as Transaccion[]

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto pb-12">
      <div>
        <h1 className="text-foreground">Libro Mayor</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Historial inmutable de todas las operaciones
        </p>
      </div>

      <TransactionsView transacciones={transacciones} />
    </div>
  )
}
