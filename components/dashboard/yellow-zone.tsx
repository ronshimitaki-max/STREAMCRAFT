'use client'

import { useState, useTransition } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { Bell, User, MessageSquare, Wallet, Check, X, CheckCircle2 } from 'lucide-react'
import { toast } from 'sonner'
import { ZoneHeader } from './zone-header'
import { ClienteConDias, RecargaPendiente } from '@/lib/types'
import { whatsappLink, mensajeSaldoBajo } from '@/lib/utils'
import {
  aprobarRecargaPendiente,
  rechazarRecargaPendiente,
} from '@/lib/actions/recargas-pendientes'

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
  saldosCriticos: ClienteConDias[]
  recargasPendientes: RecargaPendiente[]
}

export function YellowZone({ saldosCriticos, recargasPendientes }: Props) {
  const [procesadas, setProcesadas] = useState<Set<string>>(new Set())
  const [, startTransition] = useTransition()

  const pendientes = recargasPendientes.filter(r => !procesadas.has(r.id))
  const total = saldosCriticos.length + pendientes.length

  function handleAprobar(id: string, nombre: string, monto: number) {
    setProcesadas(prev => new Set(prev).add(id))
    startTransition(async () => {
      const result = await aprobarRecargaPendiente(id)
      if (result.error) {
        setProcesadas(prev => {
          const next = new Set(prev)
          next.delete(id)
          return next
        })
        toast.error('No se pudo aprobar', { description: result.error })
      } else {
        toast.success(`Recarga aprobada — ${nombre}`, {
          description: `RD$${monto.toLocaleString()} añadidos al saldo.`,
        })
      }
    })
  }

  function handleRechazar(id: string, nombre: string) {
    setProcesadas(prev => new Set(prev).add(id))
    startTransition(async () => {
      const result = await rechazarRecargaPendiente({ id })
      if (result.error) {
        setProcesadas(prev => {
          const next = new Set(prev)
          next.delete(id)
          return next
        })
        toast.error('No se pudo rechazar', { description: result.error })
      } else {
        toast.info(`Recarga de ${nombre} rechazada`)
      }
    })
  }

  return (
    <motion.div variants={stagger} initial="hidden" animate="visible" className="space-y-4">
      <ZoneHeader
        dotColor="bg-amber-500"
        title="Zona Amarilla — Gestión"
        subtitle="Notificaciones y validaciones pendientes"
        count={total}
        badgeClass="bg-amber-500/10 text-amber-500 border border-amber-500/20"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Saldos Críticos */}
        <motion.div
          variants={fadeUp}
          className="bg-card border border-amber-500/15 rounded-xl overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-amber-500" />
              <span className="text-sm font-semibold text-foreground">Saldos Críticos</span>
            </div>
            <span className="text-xs font-semibold bg-amber-500/10 text-amber-500 px-2 py-0.5 rounded-full">
              ≤5 días
            </span>
          </div>
          <div className="divide-y divide-border min-h-[120px]">
            {saldosCriticos.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 gap-2 text-muted-foreground text-sm">
                <CheckCircle2 className="w-8 h-8 text-emerald-500" />
                Sin alertas de saldo
              </div>
            ) : (
              saldosCriticos.map((c, i) => {
                const dias = c.dias_restantes ?? 0
                const mensaje = mensajeSaldoBajo(c.nombre_completo.split(' ')[0], dias)
                const wa = whatsappLink(c.telefono_whatsapp, mensaje)
                return (
                  <div key={c.id} className="flex items-center gap-3 px-4 py-3">
                    <div className="w-7 h-7 rounded-full bg-amber-500/10 flex items-center justify-center shrink-0">
                      <User className="w-3.5 h-3.5 text-amber-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1.5">
                        <p className="text-sm font-semibold text-foreground truncate">
                          {c.nombre_completo}
                        </p>
                        <span className="text-xs text-muted-foreground ml-2 shrink-0">
                          ~{dias}d
                        </span>
                      </div>
                      <div className="h-1 bg-border rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.min((dias / 5) * 100, 100)}%` }}
                          transition={{ duration: 0.9, delay: 0.15 * i, ease: 'easeOut' }}
                          className={`h-full rounded-full ${
                            dias <= 1
                              ? 'bg-red-500'
                              : dias <= 2
                                ? 'bg-orange-500'
                                : 'bg-amber-500'
                          }`}
                        />
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        RD${Number(c.saldo_actual).toLocaleString()} disponibles
                      </p>
                    </div>
                    <motion.a
                      whileHover={{ scale: 1.08 }}
                      whileTap={{ scale: 0.92 }}
                      href={wa}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => toast.info(`Avisando a ${c.nombre_completo.split(' ')[0]}`)}
                      title="Generar aviso WhatsApp"
                      className="shrink-0 w-7 h-7 rounded-lg bg-amber-500/10 text-amber-500 hover:bg-amber-500 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                    </motion.a>
                  </div>
                )
              })
            )}
          </div>
        </motion.div>

        {/* Recargas Pendientes */}
        <motion.div
          variants={fadeUp}
          className="bg-card border border-amber-500/15 rounded-xl overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wallet className="w-4 h-4 text-amber-500" />
              <span className="text-sm font-semibold text-foreground">Validar Recargas</span>
            </div>
            <span className="text-xs font-semibold bg-amber-500/10 text-amber-500 px-2 py-0.5 rounded-full">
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
                  className="flex flex-col items-center justify-center py-10 gap-2 text-muted-foreground text-sm"
                >
                  <CheckCircle2 className="w-8 h-8 text-emerald-500" />
                  Sin recargas por validar
                </motion.div>
              ) : (
                pendientes.map(r => (
                  <motion.div
                    key={r.id}
                    layout
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0, x: -20 }}
                    transition={{ duration: 0.25 }}
                    className="flex items-start justify-between px-4 py-3 gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">
                        {r.clientes?.nombre_completo ?? '—'}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5 truncate">
                        {r.referencia_bancaria ?? 'Sin referencia'}
                      </p>
                      <p className="text-sm font-bold text-foreground mt-1 tabular-nums">
                        RD${Number(r.monto).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex flex-col gap-1.5 shrink-0">
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() =>
                          handleAprobar(
                            r.id,
                            r.clientes?.nombre_completo ?? 'cliente',
                            Number(r.monto),
                          )
                        }
                        className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500 hover:text-white rounded-md transition-colors cursor-pointer"
                      >
                        <Check className="w-3 h-3" />
                        Aprobar
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() =>
                          handleRechazar(r.id, r.clientes?.nombre_completo ?? 'cliente')
                        }
                        className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1 text-destructive hover:bg-destructive/10 rounded-md transition-colors cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                        Rechazar
                      </motion.button>
                    </div>
                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </div>
    </motion.div>
  )
}
