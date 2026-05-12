'use client'

import { motion } from 'motion/react'

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.38, ease: [0.25, 0.46, 0.45, 0.94] as const },
  },
}

type Props = {
  dotColor: string
  pulse?: boolean
  title: string
  subtitle: string
  count: number
  badgeClass?: string
}

export function ZoneHeader({ dotColor, pulse, title, subtitle, count, badgeClass }: Props) {
  return (
    <motion.div variants={fadeUp} className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="relative flex-shrink-0">
          <div className={`w-2 h-2 rounded-full ${dotColor}`} />
          {pulse && count > 0 && (
            <div className={`absolute inset-0 rounded-full ${dotColor} animate-ping opacity-75`} />
          )}
        </div>
        <div>
          <h2 className="text-sm font-bold text-foreground">{title}</h2>
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        </div>
      </div>
      {count > 0 && badgeClass && (
        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${badgeClass}`}>
          {count} {count === 1 ? 'ítem' : 'ítems'}
        </span>
      )}
    </motion.div>
  )
}
