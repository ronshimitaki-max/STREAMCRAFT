'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'motion/react'
import { Search, User, ChevronRight } from 'lucide-react'
import { AddFundsDialog } from './add-funds-dialog'
import { Cliente } from '@/lib/types'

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

const estadoConfig: Record<Cliente['estado'], { label: string; class: string }> = {
  Activo: {
    label: 'Activo',
    class: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  },
  Moroso: { label: 'Moroso', class: 'bg-red-500/10 text-red-500' },
  Inactivo: { label: 'Inactivo', class: 'bg-muted text-muted-foreground' },
}

type ClienteConServicios = Cliente & {
  suscripciones_activas: {
    id: string
    fecha_proximo_cobro: string
    estado_suscripcion: 'Activa' | 'Suspendida'
    cuentas_maestras: { proveedor: string } | null
  }[]
}

function proximoCobro(
  subs: ClienteConServicios['suscripciones_activas'],
): { fecha: string; dias: number } | null {
  const activas = subs.filter(s => s.estado_suscripcion === 'Activa')
  if (activas.length === 0) return null
  const fechas = activas
    .map(s => s.fecha_proximo_cobro)
    .sort()
  const fecha = fechas[0]
  const ms = new Date(fecha).getTime() - new Date().setHours(0, 0, 0, 0)
  const dias = Math.ceil(ms / (1000 * 60 * 60 * 24))
  return { fecha, dias }
}

function formatFechaCorta(fecha: string): string {
  return new Date(fecha).toLocaleDateString('es-DO', {
    day: '2-digit',
    month: 'short',
  })
}

type Props = {
  clientes: ClienteConServicios[]
}

export function ClientesList({ clientes }: Props) {
  const [search, setSearch] = useState('')
  const router = useRouter()

  const filtered = clientes.filter(
    c =>
      c.nombre_completo.toLowerCase().includes(search.toLowerCase()) ||
      c.telefono_whatsapp.includes(search),
  )

  return (
    <div className="space-y-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
        className="relative"
      >
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Buscar por nombre o teléfono..."
          className="w-full pl-10 pr-4 py-2.5 bg-card border border-border rounded-xl text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-shadow"
        />
      </motion.div>

      <motion.div
        variants={stagger}
        initial="hidden"
        animate="visible"
        className="bg-card border border-border rounded-xl overflow-hidden"
      >
        <div className="hidden md:grid grid-cols-[1fr_1fr_auto_auto_auto_auto_auto] gap-4 px-4 py-3 border-b border-border">
          {['Cliente', 'Servicios', 'Saldo', 'Próximo cobro', 'Estado', 'Acción', ''].map(
            (h, i) => (
              <span
                key={i}
                className="text-xs font-semibold text-muted-foreground uppercase tracking-wider"
              >
                {h}
              </span>
            ),
          )}
        </div>

        <div className="divide-y divide-border">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              {search ? 'Sin resultados para tu búsqueda' : 'No hay clientes registrados'}
            </div>
          ) : (
            filtered.map(c => {
              const estado = estadoConfig[c.estado]
              const servicios = c.suscripciones_activas
                .map(s => s.cuentas_maestras?.proveedor)
                .filter(Boolean) as string[]
              const proximo = proximoCobro(c.suscripciones_activas)
              return (
                <motion.div
                  key={c.id}
                  variants={fadeUp}
                  onClick={() => router.push(`/clientes/${c.id}`)}
                  className="flex flex-col md:grid md:grid-cols-[1fr_1fr_auto_auto_auto_auto_auto] md:items-center px-4 py-3.5 gap-3 md:gap-4 hover:bg-muted/30 transition-colors cursor-pointer group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <User className="w-3.5 h-3.5 text-primary" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                        {c.nombre_completo}
                      </p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1.5 flex-wrap">
                        <span>{c.telefono_whatsapp}</span>
                        {c.dia_pago && (
                          <>
                            <span className="text-muted-foreground/30">•</span>
                            <span className="text-primary font-semibold">Pago: día {c.dia_pago}</span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground truncate">
                    {servicios.length > 0 ? servicios.join(', ') : '—'}
                  </p>
                  <p
                    className={`text-sm font-bold tabular-nums ${
                      Number(c.saldo_actual) === 0 ? 'text-red-500' : 'text-foreground'
                    }`}
                  >
                    RD${Number(c.saldo_actual).toLocaleString()}
                  </p>
                  {proximo ? (
                    <div className="text-right">
                      <p
                        className={`text-xs font-semibold tabular-nums ${
                          proximo.dias <= 2
                            ? 'text-red-500'
                            : proximo.dias <= 5
                              ? 'text-amber-500'
                              : 'text-foreground'
                        }`}
                      >
                        {formatFechaCorta(proximo.fecha)}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {proximo.dias < 0
                          ? `vencido ${Math.abs(proximo.dias)}d`
                          : proximo.dias === 0
                            ? 'hoy'
                            : `en ${proximo.dias}d`}
                      </p>
                    </div>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                  <span
                    className={`text-xs font-semibold px-2.5 py-1 rounded-full w-fit ${estado.class}`}
                  >
                    {estado.label}
                  </span>
                  <div onClick={e => e.stopPropagation()}>
                    <AddFundsDialog
                      clienteId={c.id}
                      nombreCliente={c.nombre_completo}
                    />
                  </div>
                  <ChevronRight className="hidden md:block w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                </motion.div>
              )
            })
          )}
        </div>
      </motion.div>
    </div>
  )
}
