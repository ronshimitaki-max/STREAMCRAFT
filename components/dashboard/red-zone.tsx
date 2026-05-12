'use client'

import { useState, useTransition } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { AlertTriangle, Clock, CheckCircle2, User, Server } from 'lucide-react'
import { toast } from 'sonner'
import { ZoneHeader } from './zone-header'
import { confirmManualCut } from '@/lib/actions/subscriptions'
import { Cliente, CuentaMaestra, SuscripcionActiva } from '@/lib/types'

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

type CorteItem = SuscripcionActiva & { clientes: Cliente; cuentas_maestras: CuentaMaestra }

type Props = {
  cortes: CorteItem[]
  renovaciones: (CuentaMaestra & { dias: number })[]
}

export function RedZone({ cortes, renovaciones }: Props) {
  const [confirmados, setConfirmados] = useState<Set<string>>(new Set())
  const [, startTransition] = useTransition()

  const pendientes = cortes.filter(c => !confirmados.has(c.id))
  const total = pendientes.length + renovaciones.length

  function handleConfirmCut(id: string, nombre: string) {
    setConfirmados(prev => new Set(prev).add(id))
    startTransition(async () => {
      const result = await confirmManualCut(id)
      if (result.error) {
        setConfirmados(prev => {
          const next = new Set(prev)
          next.delete(id)
          return next
        })
        toast.error('Error al confirmar', { description: result.error })
      } else {
        toast.success(`Corte confirmado — ${nombre}`, {
          description: 'Perfil marcado como suspendido en el sistema.',
        })
      }
    })
  }

  return (
    <motion.div variants={stagger} initial="hidden" animate="visible" className="space-y-4">
      <ZoneHeader
        dotColor="bg-red-500"
        pulse
        title="Zona Roja — Acción Inmediata"
        subtitle="Requiere tu intervención manual ahora"
        count={total}
        badgeClass="bg-red-500/10 text-red-500 border border-red-500/20"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Cortes Pendientes */}
        <motion.div
          variants={fadeUp}
          className="bg-card border border-red-500/15 rounded-xl overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-500" />
              <span className="text-sm font-semibold text-foreground">Cortes Pendientes</span>
            </div>
            <span className="text-xs font-semibold bg-red-500/10 text-red-500 px-2 py-0.5 rounded-full">
              {pendientes.length}
            </span>
          </div>
          <div className="divide-y divide-border min-h-[120px]">
            <AnimatePresence mode="popLayout">
              {pendientes.length === 0 ? (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex flex-col items-center justify-center py-10 gap-2 text-muted-foreground"
                >
                  <CheckCircle2 className="w-8 h-8 text-emerald-500" />
                  <span className="text-sm">Sin cortes pendientes</span>
                </motion.div>
              ) : (
                pendientes.map(c => (
                  <motion.div
                    key={c.id}
                    layout
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0, x: -20 }}
                    transition={{ duration: 0.25 }}
                    className="flex items-center justify-between px-4 py-3 gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-7 h-7 rounded-full bg-red-500/10 flex items-center justify-center shrink-0">
                        <User className="w-3.5 h-3.5 text-red-500" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground truncate">
                          {c.clientes.nombre_completo}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {c.cuentas_maestras.proveedor} · {c.nombre_perfil}
                        </p>
                      </div>
                    </div>
                    <motion.button
                      whileHover={{ scale: 1.04 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => handleConfirmCut(c.id, c.clientes.nombre_completo)}
                      className="shrink-0 text-xs font-semibold px-3 py-1.5 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded-lg transition-colors cursor-pointer"
                    >
                      Confirmar Corte
                    </motion.button>
                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        {/* Renovaciones */}
        <motion.div
          variants={fadeUp}
          className="bg-card border border-orange-500/15 rounded-xl overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-orange-500" />
              <span className="text-sm font-semibold text-foreground">Renovar en 48h</span>
            </div>
            {renovaciones.length > 0 && (
              <span className="text-xs font-semibold bg-orange-500/10 text-orange-500 px-2 py-0.5 rounded-full">
                ¡Urgente!
              </span>
            )}
          </div>
          <div className="divide-y divide-border min-h-[120px]">
            {renovaciones.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 gap-2 text-muted-foreground">
                <CheckCircle2 className="w-8 h-8 text-emerald-500" />
                <span className="text-sm">Sin renovaciones próximas</span>
              </div>
            ) : (
              renovaciones.map(r => (
                <div key={r.id} className="flex items-center justify-between px-4 py-3 gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-7 h-7 rounded-full bg-orange-500/10 flex items-center justify-center shrink-0">
                      <Server className="w-3.5 h-3.5 text-orange-500" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">{r.proveedor}</p>
                      <p className="text-xs text-muted-foreground">
                        {r.slots_ocupados}/{r.capacidad_total} slots en uso
                      </p>
                    </div>
                  </div>
                  <div
                    className={`shrink-0 text-xs font-bold px-2.5 py-1.5 rounded-lg ${
                      r.dias <= 1 ? 'bg-red-500/10 text-red-500' : 'bg-orange-500/10 text-orange-500'
                    }`}
                  >
                    {r.dias <= 0 ? 'Hoy' : `${r.dias}d`}
                  </div>
                </div>
              ))
            )}
          </div>
        </motion.div>
      </div>
    </motion.div>
  )
}
