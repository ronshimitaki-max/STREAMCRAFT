'use client'

import { useState, useTransition } from 'react'
import { motion } from 'motion/react'
import { TrendingUp } from 'lucide-react'
import { toast } from 'sonner'
import { Modal } from '@/components/ui/modal'
import { FormInput, FormTextarea } from '@/components/ui/form-input'
import { PrimaryButton } from '@/components/ui/primary-button'
import { addFunds } from '@/lib/actions/clients'

type Props = {
  clienteId: string
  nombreCliente: string
}

export function AddFundsDialog({ clienteId, nombreCliente }: Props) {
  const [open, setOpen] = useState(false)
  const [monto, setMonto] = useState('')
  const [referencia, setReferencia] = useState('')
  const [notas, setNotas] = useState('')
  const [error, setError] = useState('')
  const [isPending, startTransition] = useTransition()

  function reset() {
    setMonto('')
    setReferencia('')
    setNotas('')
    setError('')
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    const montoNum = parseFloat(monto)
    if (isNaN(montoNum) || montoNum <= 0) {
      setError('Ingresa un monto válido')
      return
    }
    startTransition(async () => {
      const result = await addFunds({
        cliente_id: clienteId,
        monto: montoNum,
        referencia_bancaria: referencia || undefined,
        notas: notas || undefined,
      })
      if (result.error) {
        setError(result.error)
        toast.error('Error en la recarga', { description: result.error })
      } else {
        toast.success(`Recarga aprobada — ${nombreCliente}`, {
          description: `RD$${montoNum.toLocaleString()} añadidos al saldo.`,
        })
        setOpen(false)
        reset()
      }
    })
  }

  return (
    <>
      <motion.button
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.93 }}
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 bg-primary/10 text-primary hover:bg-primary hover:text-white rounded-lg transition-colors cursor-pointer"
      >
        <TrendingUp className="w-3 h-3" />
        Recargar
      </motion.button>

      <Modal
        open={open}
        onClose={() => { setOpen(false); reset() }}
        title={`Recargar saldo`}
        description={nombreCliente}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormInput
            label="Monto (DOP)"
            type="number"
            min="1"
            step="0.01"
            placeholder="0.00"
            value={monto}
            onChange={e => setMonto(e.target.value)}
            required
            disabled={isPending}
            autoFocus
          />
          <FormInput
            label="Referencia bancaria"
            placeholder="Transferencia BHD #..."
            value={referencia}
            onChange={e => setReferencia(e.target.value)}
            disabled={isPending}
          />
          <FormTextarea
            label="Notas (opcional)"
            placeholder="Observaciones..."
            value={notas}
            onChange={e => setNotas(e.target.value)}
            rows={2}
            disabled={isPending}
          />
          {error && <p className="text-xs text-destructive">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <PrimaryButton
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => { setOpen(false); reset() }}
            >
              Cancelar
            </PrimaryButton>
            <PrimaryButton type="submit" size="sm" disabled={isPending}>
              {isPending ? 'Guardando...' : 'Confirmar Recarga'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>
    </>
  )
}
