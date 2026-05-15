'use client'

import { motion } from 'motion/react'
import { AlertTriangle, CalendarDays, Server } from 'lucide-react'
import { CuentaMaestra } from '@/lib/types'

const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.06 } },
}

const fadeUp = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] as const },
  },
}

function startOfDay(d: Date): Date {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

function daysBetween(a: Date, b: Date): number {
  return Math.floor((a.getTime() - b.getTime()) / (1000 * 60 * 60 * 24))
}

function formatDayLabel(date: Date, today: Date): string {
  const diff = daysBetween(date, today)
  if (diff === 0) return 'Hoy'
  if (diff === 1) return 'Mañana'
  if (diff === -1) return 'Ayer'
  if (diff < 0) return `Hace ${Math.abs(diff)}d`
  return date.toLocaleDateString('es-DO', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
}

function formatWeekRange(start: Date, end: Date): string {
  const fmt: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }
  return `${start.toLocaleDateString('es-DO', fmt)} – ${end.toLocaleDateString('es-DO', fmt)}`
}

function dayColorClass(diffDays: number): { dot: string; bg: string; text: string } {
  if (diffDays < 0) return { dot: 'bg-red-600', bg: 'bg-red-500/15', text: 'text-red-600 dark:text-red-400' }
  if (diffDays <= 2) return { dot: 'bg-red-500', bg: 'bg-red-500/10', text: 'text-red-500' }
  if (diffDays <= 7) return { dot: 'bg-orange-500', bg: 'bg-orange-500/10', text: 'text-orange-500' }
  if (diffDays <= 14) return { dot: 'bg-amber-500', bg: 'bg-amber-500/10', text: 'text-amber-500' }
  return { dot: 'bg-emerald-500', bg: 'bg-emerald-500/10', text: 'text-emerald-500' }
}

type Props = {
  cuentas: CuentaMaestra[]
}

export function RenewalCalendar({ cuentas }: Props) {
  const today = startOfDay(new Date())

  // Cuentas con su diff de días
  const conDiff = cuentas
    .map(c => ({
      ...c,
      fecha: startOfDay(new Date(c.fecha_proxima_renovacion)),
      diff: daysBetween(startOfDay(new Date(c.fecha_proxima_renovacion)), today),
    }))
    .sort((a, b) => a.diff - b.diff)

  const vencidas = conDiff.filter(c => c.diff < 0)
  const enRango = conDiff.filter(c => c.diff >= 0 && c.diff <= 27)

  // Agrupar enRango en 4 semanas
  const semanas = [0, 1, 2, 3].map(i => {
    const start = new Date(today)
    start.setDate(today.getDate() + i * 7)
    const end = new Date(today)
    end.setDate(today.getDate() + i * 7 + 6)
    const items = enRango.filter(c => {
      const day = c.diff
      return day >= i * 7 && day < (i + 1) * 7
    })
    return { start, end, items }
  })

  const totalProximos = enRango.reduce(
    (s, c) => s + Number(c.costo_operativo_mensual),
    0,
  )
  const totalVencido = vencidas.reduce(
    (s, c) => s + Number(c.costo_operativo_mensual),
    0,
  )

  if (cuentas.length === 0) return null

  return (
    <motion.div
      variants={stagger}
      initial="hidden"
      animate="visible"
      className="space-y-3"
    >
      {/* Header */}
      <motion.div variants={fadeUp} className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <CalendarDays className="w-4 h-4 text-primary" />
          <h2 className="text-foreground">Próximas renovaciones</h2>
        </div>
        <div className="text-right">
          <p className="text-xs text-muted-foreground">A pagar en 4 semanas</p>
          <p className="text-sm font-bold text-foreground tabular-nums">
            RD${totalProximos.toLocaleString()}
          </p>
        </div>
      </motion.div>

      {/* Banner de vencidas */}
      {vencidas.length > 0 && (
        <motion.div
          variants={fadeUp}
          className="bg-card border border-red-500/30 rounded-xl p-4 space-y-3"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-500" />
            <h3 className="text-sm font-bold text-red-500">
              {vencidas.length} cuenta{vencidas.length !== 1 ? 's' : ''} vencida
              {vencidas.length !== 1 ? 's' : ''} — RD${totalVencido.toLocaleString()}
            </h3>
          </div>
          <div className="space-y-2">
            {vencidas.map(c => {
              const color = dayColorClass(c.diff)
              return (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-3 py-1"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${color.bg}`}
                    >
                      <Server className={`w-3.5 h-3.5 ${color.text}`} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">
                        {c.proveedor}
                      </p>
                      <p className={`text-xs ${color.text} font-medium`}>
                        {formatDayLabel(c.fecha, today)} ·{' '}
                        {Math.abs(c.diff)}d de retraso
                      </p>
                    </div>
                  </div>
                  <p className="text-sm font-bold text-foreground tabular-nums shrink-0">
                    RD${Number(c.costo_operativo_mensual).toLocaleString()}
                  </p>
                </div>
              )
            })}
          </div>
        </motion.div>
      )}

      {/* Timeline 4 semanas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {semanas.map((semana, i) => {
          const subtotal = semana.items.reduce(
            (s, c) => s + Number(c.costo_operativo_mensual),
            0,
          )
          return (
            <motion.div
              key={i}
              variants={fadeUp}
              className="bg-card border border-border rounded-xl overflow-hidden"
            >
              <div className="px-3 py-2 border-b border-border flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-foreground">
                    Semana {i + 1}
                  </p>
                  <p className="text-[10px] text-muted-foreground tabular-nums truncate">
                    {formatWeekRange(semana.start, semana.end)}
                  </p>
                </div>
                {semana.items.length > 0 && (
                  <span className="text-xs font-bold text-foreground tabular-nums shrink-0">
                    RD${subtotal.toLocaleString()}
                  </span>
                )}
              </div>

              <div className="p-2 space-y-1.5 min-h-[100px]">
                {semana.items.length === 0 ? (
                  <p className="text-xs text-muted-foreground text-center py-6">
                    Sin renovaciones
                  </p>
                ) : (
                  semana.items.map(c => {
                    const color = dayColorClass(c.diff)
                    return (
                      <div
                        key={c.id}
                        className="flex items-start gap-2 p-2 rounded-md bg-muted/40"
                      >
                        <div
                          className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${color.dot}`}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-foreground truncate">
                            {c.proveedor}
                          </p>
                          <p className={`text-[10px] font-medium ${color.text}`}>
                            {formatDayLabel(c.fecha, today)}
                          </p>
                          <p className="text-[10px] text-muted-foreground tabular-nums mt-0.5">
                            RD$
                            {Number(c.costo_operativo_mensual).toLocaleString()}{' '}
                            · {c.slots_ocupados}/{c.capacidad_total} slots
                          </p>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </motion.div>
          )
        })}
      </div>
    </motion.div>
  )
}
