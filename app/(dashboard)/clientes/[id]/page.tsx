import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { calcularDiasRestantes } from '@/lib/utils'
import {
  Cliente,
  CuentaMaestra,
  SuscripcionActiva,
  Transaccion,
} from '@/lib/types'
import { ClientDetailHeader } from '@/components/clientes/client-detail-header'
import { ClientDetailKpis } from '@/components/clientes/client-detail-kpis'
import { ClientDetailSubscriptions } from '@/components/clientes/client-detail-subscriptions'
import { ClientDetailTransactions } from '@/components/clientes/client-detail-transactions'

export const revalidate = 0

export default async function ClienteDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const [{ data: cliente }, { data: suscripciones }, { data: transacciones }] =
    await Promise.all([
      supabase.from('clientes').select('*').eq('id', id).single(),
      supabase
        .from('suscripciones_activas')
        .select('*, cuentas_maestras(*)')
        .eq('cliente_id', id)
        .order('estado_suscripcion'),
      supabase
        .from('transacciones')
        .select('*')
        .eq('cliente_id', id)
        .order('fecha_movimiento', { ascending: false })
        .limit(100),
    ])

  if (!cliente) notFound()

  const subs = (suscripciones ?? []) as (SuscripcionActiva & {
    cuentas_maestras: CuentaMaestra
  })[]
  const txs = (transacciones ?? []) as Transaccion[]

  const precioMensualTotal = subs
    .filter(s => s.estado_suscripcion === 'Activa')
    .reduce((sum, s) => sum + Number(s.precio_pactado_mensual), 0)

  const diasRestantes = calcularDiasRestantes(
    Number(cliente.saldo_actual),
    precioMensualTotal,
  )

  const totalRecargado = txs
    .filter(t => t.tipo_movimiento === 'Recarga')
    .reduce((sum, t) => sum + Number(t.monto), 0)

  const totalConsumido = Math.abs(
    txs
      .filter(t => t.tipo_movimiento === 'Consumo_Servicio')
      .reduce((sum, t) => sum + Number(t.monto), 0),
  )

  return (
    <div className="p-6 space-y-8 max-w-5xl mx-auto pb-12">
      <ClientDetailHeader cliente={cliente as Cliente} />
      <ClientDetailKpis
        saldoActual={Number(cliente.saldo_actual)}
        diasRestantes={diasRestantes}
        totalRecargado={totalRecargado}
        totalConsumido={totalConsumido}
      />
      <ClientDetailSubscriptions suscripciones={subs} />
      <ClientDetailTransactions transacciones={txs} />
    </div>
  )
}
