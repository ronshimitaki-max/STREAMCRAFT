'use client'

import { useState, useTransition } from 'react'
import { motion } from 'motion/react'
import { Server, Copy, Key, UserX } from 'lucide-react'
import { toast } from 'sonner'
import { AssignSlotDialog } from './assign-slot-dialog'
import { EditCuentaDialog } from './edit-cuenta-dialog'
import { DeleteCuentaButton } from './delete-cuenta-button'
import { cancelSubscription } from '@/lib/actions/subscriptions'
import { revealPassword } from '@/lib/actions/cuentas'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { Cliente, CuentaMaestra, SuscripcionActiva } from '@/lib/types'

const fadeUp = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] as const },
  },
}

const providerColors: Record<string, string> = {
  Netflix: 'bg-red-500/10 text-red-500',
  'Disney+': 'bg-blue-500/10 text-blue-500',
  Max: 'bg-purple-500/10 text-purple-500',
  HBO: 'bg-purple-500/10 text-purple-500',
  Prime: 'bg-cyan-500/10 text-cyan-500',
  Amazon: 'bg-cyan-500/10 text-cyan-500',
  Paramount: 'bg-indigo-500/10 text-indigo-500',
  Spotify: 'bg-emerald-500/10 text-emerald-500',
  YouTube: 'bg-red-500/10 text-red-500',
}

function getProviderColor(name: string): string {
  const key = Object.keys(providerColors).find(k => name.toLowerCase().includes(k.toLowerCase()))
  return key ? providerColors[key] : 'bg-primary/10 text-primary'
}

type SubConCliente = SuscripcionActiva & { clientes: Cliente }

type Props = {
  cuenta: CuentaMaestra
  suscripciones: SubConCliente[]
  clientes: Cliente[]
}

export function CuentaCard({ cuenta, suscripciones, clientes }: Props) {
  const [isPending, startTransition] = useTransition()
  const [pendingCancel, setPendingCancel] = useState<{
    id: string
    nombre: string
  } | null>(null)
  const libre = cuenta.capacidad_total - cuenta.slots_ocupados
  const pct = (cuenta.slots_ocupados / cuenta.capacidad_total) * 100
  const colorClass = getProviderColor(cuenta.proveedor)
  const isCritical =
    new Date(cuenta.fecha_proxima_renovacion) <= new Date(Date.now() + 2 * 86400000)

  const subsActivas = suscripciones.filter(s => s.estado_suscripcion === 'Activa')

  function handleConfirmCancel() {
    if (!pendingCancel) return
    const { id, nombre } = pendingCancel
    startTransition(async () => {
      const result = await cancelSubscription(id)
      if (result.error) {
        toast.error('Error', { description: result.error })
      } else {
        toast.success(`Suscripción de ${nombre} suspendida`)
      }
      setPendingCancel(null)
    })
  }

  async function copyToClipboard(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text)
      toast.success(`${label} copiado al portapapeles`)
    } catch {
      toast.error('No se pudo copiar')
    }
  }

  function handleCopyEmail() {
    copyToClipboard(cuenta.correo_acceso, 'Correo')
  }

  function handleCopyPassword() {
    startTransition(async () => {
      const result = await revealPassword(cuenta.id)
      if (result.error || !result.password) {
        toast.error('No se pudo recuperar la contraseña', {
          description: result.error ?? 'Sin contraseña',
        })
        return
      }
      await copyToClipboard(result.password, 'Contraseña')
    })
  }

  return (
    <motion.div
      variants={fadeUp}
      whileHover={{ y: -1, transition: { duration: 0.15 } }}
      className={`bg-card border rounded-xl p-4 ${
        isCritical ? 'border-orange-500/25' : 'border-border'
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${colorClass}`}
          >
            <Server className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-sm font-bold text-foreground">{cuenta.proveedor}</p>
              {isCritical && (
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-orange-500/10 text-orange-500">
                  ¡Renueva pronto!
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5 truncate">
              {cuenta.correo_acceso}
            </p>
            <div className="flex gap-1 mt-1.5">
              <motion.button
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.94 }}
                onClick={handleCopyEmail}
                title="Copiar correo"
                className="flex items-center gap-1 text-[10px] font-semibold px-2 py-1 bg-muted text-muted-foreground hover:text-foreground hover:bg-accent rounded-md transition-colors cursor-pointer"
              >
                <Copy className="w-3 h-3" />
                Correo
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.94 }}
                onClick={handleCopyPassword}
                disabled={isPending}
                title="Copiar contraseña descifrada"
                className="flex items-center gap-1 text-[10px] font-semibold px-2 py-1 bg-primary/10 text-primary hover:bg-primary hover:text-white rounded-md transition-colors cursor-pointer disabled:opacity-50"
              >
                <Key className="w-3 h-3" />
                Acceso
              </motion.button>
            </div>
          </div>
        </div>
        <div className="flex items-start gap-2 shrink-0">
          <div className="text-right">
            <p className="text-sm font-bold text-foreground tabular-nums">
              RD${Number(cuenta.costo_operativo_mensual).toLocaleString()}/mes
            </p>
            <p className="text-xs text-muted-foreground">
              Renueva: {cuenta.fecha_proxima_renovacion}
            </p>
          </div>
          <div className="flex gap-1">
            <EditCuentaDialog cuenta={cuenta} />
            <DeleteCuentaButton cuenta={cuenta} />
          </div>
        </div>
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs text-muted-foreground">
            {cuenta.slots_ocupados}/{cuenta.capacidad_total} slots ocupados
          </span>
          <span
            className={`text-xs font-semibold ${
              libre === 0 ? 'text-red-500' : 'text-emerald-500'
            }`}
          >
            {libre} libre{libre !== 1 ? 's' : ''}
          </span>
        </div>
        <div className="h-1.5 bg-border rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className={`h-full rounded-full ${
              pct >= 100 ? 'bg-red-500' : pct >= 75 ? 'bg-amber-500' : 'bg-emerald-500'
            }`}
          />
        </div>
        <div className="flex gap-1 mt-2.5">
          {Array.from({ length: cuenta.capacidad_total }).map((_, i) => (
            <div
              key={i}
              className={`flex-1 h-5 rounded-md text-[10px] flex items-center justify-center font-semibold ${
                i < cuenta.slots_ocupados
                  ? 'bg-primary/15 text-primary'
                  : 'bg-muted text-muted-foreground'
              }`}
            >
              {i < cuenta.slots_ocupados ? '●' : '○'}
            </div>
          ))}
        </div>
      </div>

      {subsActivas.length > 0 && (
        <div className="mt-4 pt-4 border-t border-border space-y-2">
          {subsActivas.map(sub => (
            <div key={sub.id} className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground truncate">
                  {sub.clientes.nombre_completo}
                </p>
                <p className="text-xs text-muted-foreground">
                  {sub.nombre_perfil}
                  {sub.pin_perfil && ` · PIN: ${sub.pin_perfil}`}
                  {' · RD$'}
                  {Number(sub.precio_pactado_mensual).toLocaleString()}/mes
                </p>
              </div>
              <motion.button
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.95 }}
                disabled={isPending}
                onClick={() =>
                  setPendingCancel({
                    id: sub.id,
                    nombre: sub.clientes.nombre_completo,
                  })
                }
                className="shrink-0 text-xs font-semibold px-2.5 py-1 text-destructive hover:bg-destructive/10 rounded-md transition-colors cursor-pointer disabled:opacity-50"
              >
                Suspender
              </motion.button>
            </div>
          ))}
        </div>
      )}

      <div className="mt-4 flex justify-end">
        <AssignSlotDialog cuenta={cuenta} clientes={clientes} />
      </div>

      <ConfirmDialog
        open={pendingCancel !== null}
        onCancel={() => setPendingCancel(null)}
        onConfirm={handleConfirmCancel}
        title="¿Suspender suscripción?"
        message={
          <>
            La suscripción de <strong>{pendingCancel?.nombre}</strong> pasará a estado{' '}
            <strong>Suspendida</strong> y dejará de cobrarse en el ciclo diario.
            <br /><br />
            El slot que ocupa quedará libre para asignar a otro cliente.
          </>
        }
        confirmLabel="Sí, suspender"
        variant="danger"
        loading={isPending}
        icon={UserX}
      />
    </motion.div>
  )
}
