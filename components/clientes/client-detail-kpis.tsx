'use client'

import { motion } from 'motion/react'
import { Wallet, Clock, ArrowUpRight, ArrowDownLeft, type LucideIcon } from 'lucide-react'
import { useCountUp } from '@/lib/hooks/use-count-up'

const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.07 } },
}

const fadeUp = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] as const },
  },
}

type Props = {
  saldoActual: number
  diasRestantes: number | null
  totalRecargado: number
  totalConsumido: number
}

export function ClientDetailKpis({
  saldoActual,
  diasRestantes,
  totalRecargado,
  totalConsumido,
}: Props) {
  return (
    <motion.div
      variants={stagger}
      initial="hidden"
      animate="visible"
      className="grid grid-cols-2 lg:grid-cols-4 gap-4"
    >
      <KpiBox
        label="Saldo Actual"
        value={saldoActual}
        prefix="RD$"
        icon={Wallet}
        iconBg="bg-primary/10 text-primary"
        colored={saldoActual === 0 ? 'text-red-500' : ''}
      />
      <DiasBox dias={diasRestantes} />
      <KpiBox
        label="Total Recargado"
        value={totalRecargado}
        prefix="RD$"
        icon={ArrowUpRight}
        iconBg="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
        colored="text-emerald-600 dark:text-emerald-400"
      />
      <KpiBox
        label="Total Consumido"
        value={totalConsumido}
        prefix="RD$"
        icon={ArrowDownLeft}
        iconBg="bg-amber-500/10 text-amber-500"
      />
    </motion.div>
  )
}

function KpiBox({
  label,
  value,
  prefix = '',
  icon: Icon,
  iconBg,
  colored = '',
}: {
  label: string
  value: number
  prefix?: string
  icon: LucideIcon
  iconBg: string
  colored?: string
}) {
  const count = useCountUp(value)
  return (
    <motion.div
      variants={fadeUp}
      whileHover={{ y: -3, transition: { duration: 0.18 } }}
      className="bg-card border border-border rounded-xl p-5 flex flex-col gap-3 cursor-default"
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">
          {label}
        </span>
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${iconBg}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <div className={`text-2xl font-bold tabular-nums tracking-tight ${colored || 'text-foreground'}`}>
        {prefix}
        {count.toLocaleString()}
      </div>
    </motion.div>
  )
}

function DiasBox({ dias }: { dias: number | null }) {
  return (
    <motion.div
      variants={fadeUp}
      whileHover={{ y: -3, transition: { duration: 0.18 } }}
      className="bg-card border border-border rounded-xl p-5 flex flex-col gap-3 cursor-default"
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">
          Días Restantes
        </span>
        <div
          className={`w-8 h-8 rounded-lg flex items-center justify-center ${
            dias === null
              ? 'bg-muted text-muted-foreground'
              : dias <= 2
                ? 'bg-red-500/10 text-red-500'
                : dias <= 5
                  ? 'bg-amber-500/10 text-amber-500'
                  : 'bg-emerald-500/10 text-emerald-500'
          }`}
        >
          <Clock className="w-4 h-4" />
        </div>
      </div>
      <div
        className={`text-2xl font-bold tabular-nums tracking-tight ${
          dias === null
            ? 'text-muted-foreground'
            : dias <= 2
              ? 'text-red-500'
              : dias <= 5
                ? 'text-amber-500'
                : 'text-foreground'
        }`}
      >
        {dias === null ? '—' : `${dias}d`}
      </div>
    </motion.div>
  )
}
