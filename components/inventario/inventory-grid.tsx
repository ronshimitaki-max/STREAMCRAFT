'use client'

import { motion } from 'motion/react'
import { CuentaCard } from './cuenta-card'
import { Cliente, CuentaMaestra, SuscripcionActiva } from '@/lib/types'

const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.07 } },
}

type Props = {
  cuentas: CuentaMaestra[]
  clientes: Cliente[]
  suscripciones: (SuscripcionActiva & { clientes: Cliente })[]
}

export function InventoryGrid({ cuentas, clientes, suscripciones }: Props) {
  if (cuentas.length === 0) {
    return (
      <div className="bg-card border border-border rounded-xl py-12 text-center">
        <p className="text-sm text-muted-foreground">No hay cuentas registradas todavía.</p>
      </div>
    )
  }

  return (
    <motion.div
      variants={stagger}
      initial="hidden"
      animate="visible"
      className="grid grid-cols-1 md:grid-cols-2 gap-4"
    >
      {cuentas.map(cuenta => (
        <CuentaCard
          key={cuenta.id}
          cuenta={cuenta}
          suscripciones={suscripciones.filter(s => s.cuenta_id === cuenta.id)}
          clientes={clientes}
        />
      ))}
    </motion.div>
  )
}
