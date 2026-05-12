'use client'

import { useState } from 'react'
import { motion } from 'motion/react'
import { Search, ArrowUpRight, ArrowDownLeft, AlertOctagon } from 'lucide-react'
import { Transaccion, TipoMovimiento } from '@/lib/types'

const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.04 } },
}

const fadeUp = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] as const },
  },
}

const txConfig: Record<
  TipoMovimiento,
  { label: string; icon: typeof ArrowUpRight; colorClass: string; amountClass: string }
> = {
  Recarga: {
    label: 'Recarga',
    icon: ArrowUpRight,
    colorClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    amountClass: 'text-emerald-600 dark:text-emerald-400',
  },
  Consumo_Servicio: {
    label: 'Consumo',
    icon: ArrowDownLeft,
    colorClass: 'bg-primary/10 text-primary',
    amountClass: 'text-muted-foreground',
  },
  Ajuste_Penalidad: {
    label: 'Penalidad',
    icon: AlertOctagon,
    colorClass: 'bg-red-500/10 text-red-500',
    amountClass: 'text-red-500',
  },
}

type FiltroOption = 'Todos' | TipoMovimiento

type Props = {
  transacciones: Transaccion[]
}

export function TransactionsView({ transacciones }: Props) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<FiltroOption>('Todos')

  const totalRecargado = transacciones
    .filter(t => t.tipo_movimiento === 'Recarga')
    .reduce((s, t) => s + Number(t.monto), 0)
  const totalConsumido = Math.abs(
    transacciones
      .filter(t => t.tipo_movimiento === 'Consumo_Servicio')
      .reduce((s, t) => s + Number(t.monto), 0),
  )

  const filtered = transacciones.filter(t => {
    const matchFilter = filter === 'Todos' || t.tipo_movimiento === filter
    const nombre = t.clientes?.nombre_completo ?? ''
    const matchSearch =
      nombre.toLowerCase().includes(search.toLowerCase()) ||
      (t.referencia_bancaria ?? '').toLowerCase().includes(search.toLowerCase())
    return matchFilter && matchSearch
  })

  const filters: { id: FiltroOption; label: string }[] = [
    { id: 'Todos', label: 'Todos' },
    { id: 'Recarga', label: 'Recargas' },
    { id: 'Consumo_Servicio', label: 'Consumos' },
    { id: 'Ajuste_Penalidad', label: 'Penalidades' },
  ]

  return (
    <div className="space-y-6">
      {/* Summary cards */}
      <motion.div
        variants={stagger}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 sm:grid-cols-3 gap-4"
      >
        {[
          {
            label: 'Total Recargado',
            value: `RD$${totalRecargado.toLocaleString()}`,
            color: 'text-emerald-600 dark:text-emerald-400',
          },
          {
            label: 'Total Consumido',
            value: `RD$${totalConsumido.toLocaleString()}`,
            color: 'text-muted-foreground',
          },
          {
            label: 'Balance Neto',
            value: `RD$${(totalRecargado - totalConsumido).toLocaleString()}`,
            color: 'text-primary',
          },
        ].map(s => (
          <motion.div
            key={s.label}
            variants={fadeUp}
            whileHover={{ y: -2 }}
            className="bg-card border border-border rounded-xl p-5"
          >
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              {s.label}
            </p>
            <p className={`text-2xl font-bold mt-2 tabular-nums ${s.color}`}>{s.value}</p>
          </motion.div>
        ))}
      </motion.div>

      {/* Filters */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
        className="flex flex-col sm:flex-row gap-3"
      >
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Buscar por cliente o referencia..."
            className="w-full pl-10 pr-4 py-2.5 bg-card border border-border rounded-xl text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-shadow"
          />
        </div>
        <div className="flex gap-1.5 overflow-x-auto">
          {filters.map(f => (
            <motion.button
              key={f.id}
              whileTap={{ scale: 0.95 }}
              onClick={() => setFilter(f.id)}
              className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                filter === f.id
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-card border border-border text-muted-foreground hover:text-foreground hover:bg-muted'
              }`}
            >
              {f.label}
            </motion.button>
          ))}
        </div>
      </motion.div>

      {/* Transactions list */}
      <motion.div
        variants={stagger}
        initial="hidden"
        animate="visible"
        className="bg-card border border-border rounded-xl overflow-hidden"
      >
        <div className="hidden md:grid grid-cols-[auto_1fr_auto_auto_auto] gap-4 px-4 py-3 border-b border-border">
          {['Tipo', 'Cliente', 'Monto', 'Referencia', 'Fecha'].map(h => (
            <span
              key={h}
              className="text-xs font-semibold text-muted-foreground uppercase tracking-wider"
            >
              {h}
            </span>
          ))}
        </div>

        <div className="divide-y divide-border">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              {search || filter !== 'Todos'
                ? 'Sin movimientos para los filtros aplicados'
                : 'Sin transacciones registradas'}
            </div>
          ) : (
            filtered.map(tx => {
              const cfg = txConfig[tx.tipo_movimiento]
              const Icon = cfg.icon
              return (
                <motion.div
                  key={tx.id}
                  variants={fadeUp}
                  className="flex flex-col md:grid md:grid-cols-[auto_1fr_auto_auto_auto] md:items-center px-4 py-3.5 gap-2 md:gap-4 hover:bg-muted/30 transition-colors"
                >
                  <div
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold w-fit ${cfg.colorClass}`}
                  >
                    <Icon className="w-3 h-3" />
                    {cfg.label}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">
                      {tx.clientes?.nombre_completo ?? '—'}
                    </p>
                  </div>
                  <p className={`text-sm font-bold tabular-nums ${cfg.amountClass}`}>
                    {Number(tx.monto) > 0 ? '+' : ''}RD$
                    {Math.abs(Number(tx.monto)).toLocaleString()}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {tx.referencia_bancaria ?? '—'}
                  </p>
                  <p className="text-xs text-muted-foreground whitespace-nowrap">
                    {new Date(tx.fecha_movimiento).toLocaleString('es-DO', {
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </motion.div>
              )
            })
          )}
        </div>
      </motion.div>
    </div>
  )
}
