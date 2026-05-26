'use client'

import Link from 'next/link'
import { motion } from 'motion/react'
import { ArrowLeft, MessageSquare, User, CalendarDays } from 'lucide-react'
import { AddFundsDialog } from './add-funds-dialog'
import { EditClienteDialog } from './edit-cliente-dialog'
import { DeleteClienteButton } from './delete-cliente-button'
import { ChangePaymentDateDialog } from './change-payment-date-dialog'
import { Cliente } from '@/lib/types'
import { whatsappLink } from '@/lib/utils'

const estadoConfig: Record<Cliente['estado'], { label: string; class: string }> = {
  Activo: {
    label: 'Activo',
    class: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  },
  Moroso: { label: 'Moroso', class: 'bg-red-500/10 text-red-500' },
  Inactivo: { label: 'Inactivo', class: 'bg-muted text-muted-foreground' },
}

type Props = {
  cliente: Cliente
  proximoCobro: string | null
  serviciosActivos: number
}

function formatFechaLarga(fecha: string): string {
  return new Date(fecha).toLocaleDateString('es-DO', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function diasHasta(fecha: string): number {
  const ms = new Date(fecha).getTime() - new Date().setHours(0, 0, 0, 0)
  return Math.ceil(ms / (1000 * 60 * 60 * 24))
}

export function ClientDetailHeader({ cliente, proximoCobro, serviciosActivos }: Props) {
  const estado = estadoConfig[cliente.estado]
  const mensajeGenerico = `Hola ${cliente.nombre_completo.split(' ')[0]}, te escribo desde StreamCraft.`
  const waLink = whatsappLink(cliente.telefono_whatsapp, mensajeGenerico)
  const dias = proximoCobro ? diasHasta(proximoCobro) : null
  const colorFecha =
    dias === null
      ? 'text-muted-foreground'
      : dias <= 2
        ? 'text-red-500'
        : dias <= 5
          ? 'text-amber-500'
          : 'text-foreground'

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-4"
    >
      <Link
        href="/clientes"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Volver a clientes
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
            <User className="w-6 h-6 text-primary" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-foreground truncate">{cliente.nombre_completo}</h1>
              <span
                className={`text-xs font-semibold px-2.5 py-1 rounded-full ${estado.class}`}
              >
                {estado.label}
              </span>
            </div>
            <p className="text-sm text-muted-foreground mt-0.5 tabular-nums flex items-center gap-1.5 flex-wrap">
              <span>{cliente.telefono_whatsapp}</span>
              {cliente.dia_pago && (
                <>
                  <span className="text-muted-foreground/30">•</span>
                  <span className="text-primary font-semibold">Día de pago: {cliente.dia_pago} de cada mes</span>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <EditClienteDialog cliente={cliente} />
          <DeleteClienteButton cliente={cliente} />
          <motion.a
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.95 }}
            href={waLink}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-3 py-2 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500 hover:text-white rounded-lg text-sm font-semibold transition-colors cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            WhatsApp
          </motion.a>
          <AddFundsDialog
            clienteId={cliente.id}
            nombreCliente={cliente.nombre_completo}
          />
        </div>
      </div>

      {/* Panel de fecha de cobro consolidada */}
      {serviciosActivos > 0 && (
        <div className="bg-card border border-border rounded-xl p-4 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <CalendarDays className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Próximo cobro
              </p>
              {proximoCobro ? (
                <p className={`text-base font-bold ${colorFecha}`}>
                  {formatFechaLarga(proximoCobro)}
                  <span className="ml-2 text-xs font-medium text-muted-foreground">
                    {dias !== null && dias < 0
                      ? `(vencido ${Math.abs(dias)}d)`
                      : dias === 0
                        ? '(hoy)'
                        : dias === 1
                          ? '(mañana)'
                          : `(en ${dias} días)`}
                  </span>
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">Sin fecha definida</p>
              )}
              <p className="text-xs text-muted-foreground mt-0.5">
                Aplica a los {serviciosActivos} servicio
                {serviciosActivos !== 1 ? 's' : ''} activo
                {serviciosActivos !== 1 ? 's' : ''} de este cliente
              </p>
            </div>
          </div>
          <ChangePaymentDateDialog
            clienteId={cliente.id}
            nombreCliente={cliente.nombre_completo}
            fechaActual={proximoCobro}
            serviciosCount={serviciosActivos}
          />
        </div>
      )}
    </motion.div>
  )
}
