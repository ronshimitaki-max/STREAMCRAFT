'use client'

import { motion } from 'motion/react'
import { type LucideIcon } from 'lucide-react'
import { useCountUp } from '@/lib/hooks/use-count-up'

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.38, ease: [0.25, 0.46, 0.45, 0.94] as const },
  },
}

type Props = {
  label: string
  value: number
  iconBg: string
  icon: LucideIcon
}

export function KpiCard({ label, value, iconBg, icon: Icon }: Props) {
  const count = useCountUp(value)
  return (
    <motion.div
      variants={fadeUp}
      whileHover={{ y: -3, transition: { duration: 0.18 } }}
      className="bg-card border border-border rounded-xl p-5 flex flex-col gap-4 cursor-default"
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">
          {label}
        </span>
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${iconBg}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <div className="text-2xl font-bold text-foreground tabular-nums tracking-tight">
        RD${count.toLocaleString()}
      </div>
    </motion.div>
  )
}
