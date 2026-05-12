'use client'

import { motion } from 'motion/react'
import { Server, Users, AlertTriangle, BadgeDollarSign } from 'lucide-react'
import { ZoneHeader } from './zone-header'

const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
}

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.38, ease: [0.25, 0.46, 0.45, 0.94] as const },
  },
}

type Props = {
  slotsLibres: number
  slotsTotales: number
  clientesActivos: number
  clientesMorosos: number
  cobradoMes: number
}

export function GreenZone({
  slotsLibres,
  slotsTotales,
  clientesActivos,
  clientesMorosos,
  cobradoMes,
}: Props) {
  const stats = [
    {
      label: 'Slots Libres',
      value: slotsLibres.toString(),
      sub: `de ${slotsTotales} totales`,
      color: 'text-emerald-500',
      bg: 'bg-emerald-500/10 text-emerald-500',
      icon: Server,
    },
    {
      label: 'Clientes Activos',
      value: clientesActivos.toString(),
      sub: 'suscripciones en curso',
      color: 'text-primary',
      bg: 'bg-primary/10 text-primary',
      icon: Users,
    },
    {
      label: 'Clientes Morosos',
      value: clientesMorosos.toString(),
      sub: 'saldo insuficiente',
      color: clientesMorosos > 0 ? 'text-red-500' : 'text-emerald-500',
      bg:
        clientesMorosos > 0
          ? 'bg-red-500/10 text-red-500'
          : 'bg-emerald-500/10 text-emerald-500',
      icon: AlertTriangle,
    },
    {
      label: 'Cobrado este Mes',
      value:
        cobradoMes >= 1000
          ? `RD$${(cobradoMes / 1000).toFixed(1)}K`
          : `RD$${cobradoMes.toLocaleString()}`,
      sub: 'consumos procesados',
      color: 'text-emerald-500',
      bg: 'bg-emerald-500/10 text-emerald-500',
      icon: BadgeDollarSign,
    },
  ]

  return (
    <motion.div variants={stagger} initial="hidden" animate="visible" className="space-y-4">
      <ZoneHeader
        dotColor="bg-emerald-500"
        title="Zona Verde — Salud del Negocio"
        subtitle="Visión general del estado del sistema"
        count={0}
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(stat => {
          const Icon = stat.icon
          return (
            <motion.div
              key={stat.label}
              variants={fadeUp}
              whileHover={{ y: -2, transition: { duration: 0.18 } }}
              className="bg-card border border-emerald-500/10 rounded-xl p-4 cursor-default"
            >
              <div
                className={`w-7 h-7 rounded-lg ${stat.bg} flex items-center justify-center mb-3`}
              >
                <Icon className="w-3.5 h-3.5" />
              </div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                {stat.label}
              </p>
              <p className={`text-2xl font-bold mt-1.5 tracking-tight ${stat.color}`}>
                {stat.value}
              </p>
              <p className="text-xs text-muted-foreground mt-1">{stat.sub}</p>
            </motion.div>
          )
        })}
      </div>
    </motion.div>
  )
}
