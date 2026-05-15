'use client'

import { useState, useTransition } from 'react'
import { motion } from 'motion/react'
import { Server, UserX, Play } from 'lucide-react'
import { toast } from 'sonner'
import { cancelSubscription, reactivateSubscription } from '@/lib/actions/subscriptions'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { ChangeFechaCobroDialog } from './change-fecha-cobro-dialog'
import { CuentaMaestra, SuscripcionActiva } from '@/lib/types'

const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.05 } },
}

const fadeUp = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] as const },
  },
}

type SubConCuenta = SuscripcionActiva & { cuentas_maestras: CuentaMaestra }

type Props = {
  suscripciones: SubConCuenta[]
}

export function ClientDetailSubscriptions({ suscripciones }: Props) {
  const [pendingSuspend, setPendingSuspend] = useState<{ id: string; proveedor: string } | null>(null)
  const [pendingReactivate, setPendingReactivate] = useState<{ id: string; proveedor: string } | null>(null)
  const [isPending, startTransition] = useTransition()

  function handleSuspend() {
    if (!pendingSuspend) return
    const { id, proveedor } = pendingSuspend
    startTransition(async () => {
      const result = await cancelSubscription(id)
      if (result.error) {
        toast.error('Error al suspender', { description: result.error })
      } else {
        toast.success(`Suscripción a ${proveedor} suspendida`)
      }
      setPendingSuspend(null)
    })
  }

  function handleReactivate() {
    if (!pendingReactivate) return
    const { id, proveedor } = pendingReactivate
    startTransition(async () => {
      const result = await reactivateSubscription(id)
      if (result.error) {
        toast.error('No se pudo reactivar', { description: result.error })
      } else {
        toast.success(`Suscripción a ${proveedor} reactivada`)
      }
      setPendingReactivate(null)
    })
  }

  return (
    <section className="space-y-3">
      <h2 className="text-foreground">Suscripciones</h2>

      {suscripciones.length === 0 ? (
        <div className="bg-card border border-border rounded-xl py-10 text-center text-sm text-muted-foreground">
          Este cliente no tiene suscripciones registradas.
        </div>
      ) : (
        <motion.div
          variants={stagger}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 md:grid-cols-2 gap-3"
        >
          {suscripciones.map(s => (
            <motion.div
              key={s.id}
              variants={fadeUp}
              className="bg-card border border-border rounded-xl p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <Server className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-foreground truncate">
                      {s.cuentas_maestras.proveedor}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Perfil: {s.nombre_perfil}
                      {s.pin_perfil && ` · PIN ${s.pin_perfil}`}
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full ${
                    s.estado_suscripcion === 'Activa'
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      : 'bg-red-500/10 text-red-500'
                  }`}
                >
                  {s.estado_suscripcion}
                </span>
              </div>

              <div className="mt-3 pt-3 border-t border-border flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Precio</p>
                  <p className="text-sm font-semibold text-foreground tabular-nums">
                    RD${Number(s.precio_pactado_mensual).toLocaleString()}/mes
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-muted-foreground">Próximo cobro</p>
                  <p className="text-sm font-semibold text-foreground tabular-nums">
                    {s.fecha_proximo_cobro}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap justify-end gap-2">
                {s.estado_suscripcion === 'Activa' && (
                  <ChangeFechaCobroDialog
                    suscripcionId={s.id}
                    proveedor={s.cuentas_maestras.proveedor}
                    fechaActual={s.fecha_proximo_cobro}
                  />
                )}
                {s.estado_suscripcion === 'Activa' ? (
                  <motion.button
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.95 }}
                    disabled={isPending}
                    onClick={() =>
                      setPendingSuspend({ id: s.id, proveedor: s.cuentas_maestras.proveedor })
                    }
                    className="text-xs font-semibold px-3 py-1.5 text-destructive hover:bg-destructive/10 rounded-md transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Suspender
                  </motion.button>
                ) : (
                  <motion.button
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.95 }}
                    disabled={isPending}
                    onClick={() =>
                      setPendingReactivate({
                        id: s.id,
                        proveedor: s.cuentas_maestras.proveedor,
                      })
                    }
                    className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500 hover:text-white rounded-md transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Play className="w-3 h-3" />
                    Reactivar
                  </motion.button>
                )}
              </div>
            </motion.div>
          ))}
        </motion.div>
      )}

      <ConfirmDialog
        open={pendingSuspend !== null}
        onCancel={() => setPendingSuspend(null)}
        onConfirm={handleSuspend}
        title="¿Suspender suscripción?"
        message={
          <>
            La suscripción a <strong>{pendingSuspend?.proveedor}</strong> dejará de cobrarse y el slot quedará libre.
          </>
        }
        confirmLabel="Sí, suspender"
        variant="danger"
        loading={isPending}
        icon={UserX}
      />

      <ConfirmDialog
        open={pendingReactivate !== null}
        onCancel={() => setPendingReactivate(null)}
        onConfirm={handleReactivate}
        title="¿Reactivar suscripción?"
        message={
          <>
            La suscripción a <strong>{pendingReactivate?.proveedor}</strong> volverá a estado Activa y entrará al próximo ciclo de cobro. Se requiere saldo suficiente para el primer cobro.
          </>
        }
        confirmLabel="Sí, reactivar"
        variant="info"
        loading={isPending}
        icon={Play}
      />
    </section>
  )
}
