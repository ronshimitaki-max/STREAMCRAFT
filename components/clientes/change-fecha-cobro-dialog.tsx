'use client'

import { useState, useTransition } from 'react'
import { motion } from 'motion/react'
import { Calendar } from 'lucide-react'
import { toast } from 'sonner'
import { Modal } from '@/components/ui/modal'
import { FormInput } from '@/components/ui/form-input'
import { PrimaryButton } from '@/components/ui/primary-button'
import { updateFechaCobro } from '@/lib/actions/subscriptions'

type Props = {
  suscripcionId: string
  proveedor: string
  fechaActual: string
}

export function ChangeFechaCobroDialog({
  suscripcionId,
  proveedor,
  fechaActual,
}: Props) {
  const [open, setOpen] = useState(false)
  const [fecha, setFecha] = useState(fechaActual)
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
      const result = await updateFechaCobro(suscripcionId, fecha)
      if (result.error) {
        setError(result.error)
        toast.error('No se pudo actualizar', { description: result.error })
      } else {
        toast.success(`Fecha actualizada — ${proveedor}`)
        setOpen(false)
      }
    })
  }

  return (
    <>
      <motion.button
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setOpen(true)}
        title="Cambiar fecha de cobro"
        className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1 text-muted-foreground hover:text-foreground hover:bg-accent rounded-md transition-colors cursor-pointer"
      >
        <Calendar className="w-3 h-3" />
        Cambiar fecha
      </motion.button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Cambiar fecha de cobro"
        description={`Suscripción a ${proveedor}`}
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
            El cron de las 3:00 AM cobrará automáticamente en esta fecha si hay saldo suficiente.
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
