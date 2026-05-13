'use client'

import { motion } from 'motion/react'
import { ArrowUpRight, ArrowDownLeft, AlertOctagon, type LucideIcon } from 'lucide-react'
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
  { label: string; icon: LucideIcon; colorClass: string; amountClass: string }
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

type Props = {
  transacciones: Transaccion[]
}

export function ClientDetailTransactions({ transacciones }: Props) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-foreground">Historial</h2>
        <span className="text-xs text-muted-foreground">
          {transacciones.length} movimiento{transacciones.length !== 1 ? 's' : ''}
        </span>
      </div>

      {transacciones.length === 0 ? (
        <div className="bg-card border border-border rounded-xl py-10 text-center text-sm text-muted-foreground">
          Sin transacciones registradas para este cliente.
        </div>
      ) : (
        <motion.div
          variants={stagger}
          initial="hidden"
          animate="visible"
          className="bg-card border border-border rounded-xl overflow-hidden"
        >
          <div className="hidden md:grid grid-cols-[auto_1fr_auto_auto_auto] gap-4 px-4 py-3 border-b border-border">
            {['Tipo', 'Detalle', 'Monto', 'Referencia', 'Fecha'].map(h => (
              <span
                key={h}
                className="text-xs font-semibold text-muted-foreground uppercase tracking-wider"
              >
                {h}
              </span>
            ))}
          </div>

          <div className="divide-y divide-border">
            {transacciones.map(tx => {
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
                  <p className="text-sm text-muted-foreground truncate">
                    {tx.notas ?? (tx.suscripcion_relacionada ? 'Cobro de suscripción' : '—')}
                  </p>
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
            })}
          </div>
        </motion.div>
      )}
    </section>
  )
}
