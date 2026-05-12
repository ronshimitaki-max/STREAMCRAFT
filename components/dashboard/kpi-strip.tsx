'use client'

import { motion } from 'motion/react'
import { DollarSign, Wallet, TrendingUp } from 'lucide-react'
import { KpiCard } from './kpi-card'

const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
}

type Props = {
  capitalOperativo: number
  ingresosMensuales: number
  margenMensual: number
}

export function KpiStrip({ capitalOperativo, ingresosMensuales, margenMensual }: Props) {
  return (
    <motion.div
      variants={stagger}
      initial="hidden"
      animate="visible"
      className="grid grid-cols-1 sm:grid-cols-3 gap-4"
    >
      <KpiCard
        label="Capital Operativo"
        value={capitalOperativo}
        iconBg="bg-primary/10 text-primary"
        icon={DollarSign}
      />
      <KpiCard
        label="Ingresos / Mes"
        value={ingresosMensuales}
        iconBg="bg-amber-500/10 text-amber-500"
        icon={Wallet}
      />
      <KpiCard
        label="Margen Mensual"
        value={Math.max(margenMensual, 0)}
        iconBg="bg-emerald-500/10 text-emerald-500"
        icon={TrendingUp}
      />
    </motion.div>
  )
}
