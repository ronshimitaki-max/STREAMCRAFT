'use client'

import { motion } from 'motion/react'
import { Server, AlertCircle, CheckCircle2 } from 'lucide-react'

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
  totalSlots: number
  usedSlots: number
  freeSlots: number
}

export function InventoryStats({ totalSlots, usedSlots, freeSlots }: Props) {
  const stats = [
    {
      label: 'Total Slots',
      value: totalSlots,
      color: 'text-foreground',
      bg: 'bg-primary/10 text-primary',
      icon: Server,
    },
    {
      label: 'Slots Ocupados',
      value: usedSlots,
      color: 'text-foreground',
      bg: 'bg-amber-500/10 text-amber-500',
      icon: AlertCircle,
    },
    {
      label: 'Slots Libres',
      value: freeSlots,
      color: 'text-emerald-500',
      bg: 'bg-emerald-500/10 text-emerald-500',
      icon: CheckCircle2,
    },
  ]

  return (
    <motion.div
      variants={stagger}
      initial="hidden"
      animate="visible"
      className="grid grid-cols-1 sm:grid-cols-3 gap-4"
    >
      {stats.map(s => {
        const Icon = s.icon
        return (
          <motion.div
            key={s.label}
            variants={fadeUp}
            whileHover={{ y: -2 }}
            className="bg-card border border-border rounded-xl p-5 flex items-center gap-4"
          >
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${s.bg}`}>
              <Icon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                {s.label}
              </p>
              <p className={`text-2xl font-bold mt-0.5 ${s.color}`}>{s.value}</p>
            </div>
          </motion.div>
        )
      })}
    </motion.div>
  )
}
