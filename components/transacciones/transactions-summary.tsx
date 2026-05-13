'use client'

import { motion } from 'motion/react'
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
  totalRecargado: number
  totalConsumido: number
}

export function TransactionsSummary({ totalRecargado, totalConsumido }: Props) {
  const balance = totalRecargado - totalConsumido
  return (
    <motion.div
      variants={stagger}
      initial="hidden"
      animate="visible"
      className="grid grid-cols-1 sm:grid-cols-3 gap-4"
    >
      <SummaryBox
        label="Total Recargado"
        value={totalRecargado}
        color="text-emerald-600 dark:text-emerald-400"
      />
      <SummaryBox
        label="Total Consumido"
        value={totalConsumido}
        color="text-muted-foreground"
      />
      <SummaryBox label="Balance Neto" value={Math.max(balance, 0)} color="text-primary" />
    </motion.div>
  )
}

function SummaryBox({
  label,
  value,
  color,
}: {
  label: string
  value: number
  color: string
}) {
  const count = useCountUp(value)
  return (
    <motion.div
      variants={fadeUp}
      whileHover={{ y: -2 }}
      className="bg-card border border-border rounded-xl p-5"
    >
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
        {label}
      </p>
      <p className={`text-2xl font-bold mt-2 tabular-nums ${color}`}>
        RD${count.toLocaleString()}
      </p>
    </motion.div>
  )
}
