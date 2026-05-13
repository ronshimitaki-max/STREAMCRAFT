'use client'

import { useState, useTransition } from 'react'
import { motion } from 'motion/react'
import { TrendingUp, Check, Clock } from 'lucide-react'
import { toast } from 'sonner'
import { Modal } from '@/components/ui/modal'
import { FormInput, FormTextarea } from '@/components/ui/form-input'
import { PrimaryButton } from '@/components/ui/primary-button'
import { addFunds } from '@/lib/actions/clients'
import { crearRecargaPendiente } from '@/lib/actions/recargas-pendientes'

type Props = {
  clienteId: string
  nombreCliente: string
}

export function AddFundsDialog({ clienteId, nombreCliente }: Props) {
  const [open, setOpen] = useState(false)
  const [monto, setMonto] = useState('')
  const [referencia, setReferencia] = useState('')
  const [notas, setNotas] = useState('')
  const [aprobarYa, setAprobarYa] = useState(true)
  const [error, setError] = useState('')
  const [isPending, startTransition] = useTransition()

  function reset() {
    setMonto('')
    setReferencia('')
    setNotas('')
    setAprobarYa(true)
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
      const payload = {
        cliente_id: clienteId,
        monto: montoNum,
        referencia_bancaria: referencia || undefined,
        notas: notas || undefined,
      }

      const result = aprobarYa
        ? await addFunds(payload)
        : await crearRecargaPendiente(payload)

      if (result.error) {
        setError(result.error)
        toast.error(
          aprobarYa ? 'Error en la recarga' : 'No se pudo registrar pendiente',
          { description: result.error },
        )
      } else {
        if (aprobarYa) {
          toast.success(`Recarga aprobada — ${nombreCliente}`, {
            description: `RD$${montoNum.toLocaleString()} añadidos al saldo.`,
          })
        } else {
          toast.success(`Recarga pendiente registrada`, {
            description: `RD$${montoNum.toLocaleString()} esperando validación.`,
          })
        }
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
        onClose={() => {
          setOpen(false)
          reset()
        }}
        title="Recargar saldo"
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

          <div className="bg-muted/40 border border-border rounded-lg p-3">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setAprobarYa(true)}
                disabled={isPending}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  aprobarYa
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-500/40'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Check className="w-3.5 h-3.5" />
                Aprobar e incluir
              </button>
              <button
                type="button"
                onClick={() => setAprobarYa(false)}
                disabled={isPending}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  !aprobarYa
                    ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 ring-1 ring-amber-500/40'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                Marcar pendiente
              </button>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              {aprobarYa
                ? 'Suma al saldo inmediatamente y entra al libro mayor.'
                : 'Queda en validación. No afecta el saldo hasta que la apruebes desde el dashboard.'}
            </p>
          </div>

          {error && <p className="text-xs text-destructive">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <PrimaryButton
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setOpen(false)
                reset()
              }}
            >
              Cancelar
            </PrimaryButton>
            <PrimaryButton type="submit" size="sm" disabled={isPending}>
              {isPending
                ? 'Guardando...'
                : aprobarYa
                  ? 'Confirmar Recarga'
                  : 'Registrar Pendiente'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>
    </>
  )
}
