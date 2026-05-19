'use client'

import { useState, useTransition } from 'react'
import { motion } from 'motion/react'
import { CalendarDays } from 'lucide-react'
import { toast } from 'sonner'
import { Modal } from '@/components/ui/modal'
import { FormInput } from '@/components/ui/form-input'
import { PrimaryButton } from '@/components/ui/primary-button'
import { updateClientePaymentDate } from '@/lib/actions/subscriptions'

type Props = {
  clienteId: string
  nombreCliente: string
  fechaActual: string | null
  serviciosCount: number
}

export function ChangePaymentDateDialog({
  clienteId,
  nombreCliente,
  fechaActual,
  serviciosCount,
}: Props) {
  const [open, setOpen] = useState(false)
  const [fecha, setFecha] = useState(
    fechaActual ?? new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
  )
  const [error, setError] = useState('')
  const [isPending, startTransition] = useTransition()

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
      setError('Selecciona una fecha válida')
      return
    }
    startTransition(async () => {
      const result = await updateClientePaymentDate(clienteId, fecha)
      if (result.error) {
        setError(result.error)
        toast.error('No se pudo actualizar', { description: result.error })
      } else {
        toast.success(`Fecha actualizada — ${nombreCliente}`, {
          description: `${result.actualizadas} servicio${result.actualizadas !== 1 ? 's' : ''} sincronizado${result.actualizadas !== 1 ? 's' : ''}.`,
        })
        setOpen(false)
      }
    })
  }

  if (serviciosCount === 0) return null

  return (
    <>
      <motion.button
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 px-3 py-2 bg-card border border-border text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg text-sm font-semibold transition-colors cursor-pointer"
      >
        <CalendarDays className="w-3.5 h-3.5" />
        Cambiar fecha
      </motion.button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Cambiar fecha de cobro"
        description={`Aplicará a los ${serviciosCount} servicio${serviciosCount !== 1 ? 's' : ''} activo${serviciosCount !== 1 ? 's' : ''} de ${nombreCliente}`}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormInput
            label="Próxima fecha de cobro"
            type="date"
            value={fecha}
            onChange={e => setFecha(e.target.value)}
            required
            disabled={isPending}
            autoFocus
          />
          <p className="text-xs text-muted-foreground">
            En esta fecha el sistema descontará el total mensual del saldo del cliente. Si no
            hay saldo suficiente, las suscripciones se suspenden.
          </p>
          {error && <p className="text-xs text-destructive">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <PrimaryButton
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setOpen(false)}
            >
              Cancelar
            </PrimaryButton>
            <PrimaryButton type="submit" size="sm" disabled={isPending}>
              {isPending ? 'Guardando...' : 'Guardar fecha'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>
    </>
  )
}
