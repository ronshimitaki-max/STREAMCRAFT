'use client'

import { useState, useTransition } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import {
  Bell,
  User,
  MessageSquare,
  Wallet,
  Check,
  X,
  CheckCircle2,
  Zap,
  Calendar,
  ChevronDown,
  ChevronUp,
  Send,
} from 'lucide-react'
import { toast } from 'sonner'
import { ZoneHeader } from './zone-header'
import { ClienteConDias, RecargaPendiente } from '@/lib/types'
import {
  whatsappLink,
  mensajeSaldoBajo,
  mensajeRecordatorioDia15,
  mensajeRecordatorioDia30,
  mensajeRecordatorioGenerico,
} from '@/lib/utils'
import {
  aprobarRecargaPendiente,
  rechazarRecargaPendiente,
} from '@/lib/actions/recargas-pendientes'
import { executeManualBilling } from '@/lib/actions/billing'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import type { ClienteRecordatorio } from '@/app/(dashboard)/page'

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
  clientesRecordatorio: ClienteRecordatorio[]
}

function GrupoRecordatorio({
  titulo,
  icono,
  colorClass,
  clientes,
  generarMensaje,
}: {
  titulo: string
  icono: React.ReactNode
  colorClass: string
  clientes: ClienteRecordatorio[]
  generarMensaje: (c: ClienteRecordatorio) => string
}) {
  const [expandido, setExpandido] = useState(true)

  if (clientes.length === 0) return null

  return (
    <div className="border border-border rounded-xl overflow-hidden">
      <button
        type="button"
        onClick={() => setExpandido(v => !v)}
        className={`w-full flex items-center justify-between px-4 py-3 text-left transition-colors hover:bg-muted/20 cursor-pointer border-b border-border ${colorClass}`}
      >
        <div className="flex items-center gap-2">
          {icono}
          <span className="text-sm font-semibold">{titulo}</span>
          <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-black/10 dark:bg-white/10">
            {clientes.length}
          </span>
        </div>
        {expandido ? <ChevronUp className="w-4 h-4 opacity-60" /> : <ChevronDown className="w-4 h-4 opacity-60" />}
      </button>

      <AnimatePresence initial={false}>
        {expandido && (
          <motion.div
            key="content"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="divide-y divide-border">
              {clientes.map(c => {
                const mensaje = generarMensaje(c)
                const wa = whatsappLink(c.telefono_whatsapp, mensaje)
                const primerNombre = c.nombre_completo.split(' ')[0]
                return (
                  <div key={c.id} className="flex items-center gap-3 px-4 py-3">
                    <div className="w-7 h-7 rounded-full bg-muted flex items-center justify-center shrink-0">
                      <User className="w-3.5 h-3.5 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">
                        {c.nombre_completo}
                      </p>
                      <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                        {c.servicios.length > 0 ? (
                          c.servicios.map(s => (
                            <span
                              key={s}
                              className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-primary/10 text-primary"
                            >
                              {s}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-muted-foreground">Sin servicios activos</span>
                        )}
                      </div>
                    </div>
                    <motion.a
                      whileHover={{ scale: 1.08 }}
                      whileTap={{ scale: 0.92 }}
                      href={wa}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => toast.info(`Mensaje listo para ${primerNombre}`)}
                      title="Abrir mensaje en WhatsApp"
                      className="shrink-0 flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500 hover:text-white rounded-lg transition-colors cursor-pointer"
                    >
                      <Send className="w-3 h-3" />
                      Enviar
                    </motion.a>
                  </div>
                )
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function YellowZone({ saldosCriticos, recargasPendientes, clientesRecordatorio }: Props) {
  const [procesadas, setProcesadas] = useState<Set<string>>(new Set())
  const [confirmBilling, setConfirmBilling] = useState(false)
  const [, startTransition] = useTransition()
  const [billingPending, startBillingTransition] = useTransition()

  const pendientes = recargasPendientes.filter(r => !procesadas.has(r.id))
  const total = saldosCriticos.length + pendientes.length + clientesRecordatorio.length

  // Agrupar clientes de recordatorio por día de pago
  const clientes15 = clientesRecordatorio.filter(c => c.dia_pago === 15)
  const clientes30 = clientesRecordatorio.filter(c => c.dia_pago === 30)
  const clientesOtros = clientesRecordatorio.filter(
    c => c.dia_pago !== null && c.dia_pago !== 15 && c.dia_pago !== 30
  )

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

  function handleConfirmBilling() {
    startBillingTransition(async () => {
      const result = await executeManualBilling()
      if (result.error) {
        toast.error('Error al ejecutar cobro', { description: result.error })
        setConfirmBilling(false)
        return
      }
      if (result.total === 0) {
        toast.info('Sin suscripciones por cobrar', {
          description: 'No hay nada vencido para hoy.',
        })
        setConfirmBilling(false)
        return
      }
      toast.success('Ciclo ejecutado', {
        description: `${result.cobrados} cobradas · ${result.suspendidos} suspendidas${
          result.errores ? ` · ${result.errores} errores` : ''
        }`,
      })
      setConfirmBilling(false)
    })
  }

  return (
    <motion.div variants={stagger} initial="hidden" animate="visible" className="space-y-4">
      <ZoneHeader
        dotColor="bg-amber-500"
        title="Zona Amarilla — Gestión"
        subtitle="Cobros, recordatorios y validaciones"
        count={total}
        badgeClass="bg-amber-500/10 text-amber-500 border border-amber-500/20"
      />

      {/* ── FILA 1: Ejecutar Cobro ─────────────────────────────── */}
      <motion.div
        variants={fadeUp}
        className="bg-card border border-primary/20 rounded-xl overflow-hidden"
      >
        <div className="px-4 py-3 border-b border-border flex items-center gap-2 bg-primary/5">
          <Zap className="w-4 h-4 text-primary" />
          <span className="text-sm font-semibold text-foreground">Ejecutar Ciclo de Cobro</span>
        </div>
        <div className="px-4 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm text-foreground font-medium">
              Cobra todas las suscripciones vencidas hoy
            </p>
            <p className="text-xs text-muted-foreground max-w-sm">
              Descuenta el precio mensual del saldo de los clientes con cobro vencido. Los que no
              tengan saldo suficiente serán suspendidos automáticamente.
            </p>
          </div>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => setConfirmBilling(true)}
            disabled={billingPending}
            className="flex items-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground rounded-lg text-sm font-semibold hover:bg-primary/90 transition-colors shadow-md shadow-primary/20 cursor-pointer shrink-0 disabled:opacity-60"
          >
            <Zap className="w-3.5 h-3.5" />
            {billingPending ? 'Ejecutando...' : 'Ejecutar Cobro'}
          </motion.button>
        </div>
      </motion.div>

      {/* ── FILA 2: Recordatorios de Cobro ────────────────────── */}
      <motion.div
        variants={fadeUp}
        className="bg-card border border-amber-500/15 rounded-xl overflow-hidden"
      >
        <div className="px-4 py-3 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-amber-500" />
            <span className="text-sm font-semibold text-foreground">Recordatorios de Pago</span>
          </div>
          <span className="text-xs font-semibold bg-amber-500/10 text-amber-500 px-2 py-0.5 rounded-full">
            {clientesRecordatorio.length} clientes
          </span>
        </div>

        {clientesRecordatorio.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 gap-2 text-muted-foreground text-sm">
            <CheckCircle2 className="w-8 h-8 text-emerald-500" />
            No hay clientes con día de pago configurado
          </div>
        ) : (
          <div className="p-3 space-y-2">
            {/* Día 15 */}
            <GrupoRecordatorio
              titulo="Clientes del día 15"
              icono={<Calendar className="w-3.5 h-3.5" />}
              colorClass="text-blue-600 dark:text-blue-400"
              clientes={clientes15}
              generarMensaje={c =>
                mensajeRecordatorioDia15(c.nombre_completo.split(' ')[0], c.servicios)
              }
            />

            {/* Día 30 */}
            <GrupoRecordatorio
              titulo="Clientes del día 30"
              icono={<Calendar className="w-3.5 h-3.5" />}
              colorClass="text-violet-600 dark:text-violet-400"
              clientes={clientes30}
              generarMensaje={c =>
                mensajeRecordatorioDia30(c.nombre_completo.split(' ')[0], c.servicios)
              }
            />

            {/* Otros días */}
            {clientesOtros.length > 0 && (
              <div className="space-y-2">
                {Array.from(new Set(clientesOtros.map(c => c.dia_pago))).sort((a, b) => (a ?? 0) - (b ?? 0)).map(dia => (
                  <GrupoRecordatorio
                    key={dia}
                    titulo={`Clientes del día ${dia}`}
                    icono={<Calendar className="w-3.5 h-3.5" />}
                    colorClass="text-muted-foreground"
                    clientes={clientesOtros.filter(c => c.dia_pago === dia)}
                    generarMensaje={c =>
                      mensajeRecordatorioGenerico(
                        c.nombre_completo.split(' ')[0],
                        dia!,
                        c.servicios,
                      )
                    }
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </motion.div>

      {/* ── FILA 3: Saldos Críticos + Validar Recargas ─────────── */}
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

        {/* Validar Recargas */}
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

      {/* Confirm Dialog para el cobro */}
      <ConfirmDialog
        open={confirmBilling}
        onCancel={() => setConfirmBilling(false)}
        onConfirm={handleConfirmBilling}
        title="¿Ejecutar ciclo de cobro?"
        message={
          <>
            Esto descontará el precio mensual del saldo de{' '}
            <strong>todos los clientes con suscripciones vencidas hoy</strong>. Los que no tengan
            saldo suficiente quedarán suspendidos automáticamente.
            <br />
            <br />
            Esta acción no se puede deshacer fácilmente (cada transacción queda en el libro mayor).
          </>
        }
        confirmLabel="Sí, ejecutar cobro"
        cancelLabel="Cancelar"
        variant="warning"
        loading={billingPending}
        icon={Zap}
      />
    </motion.div>
  )
}
