'use client'

import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { Modal } from '@/components/ui/modal'
import { FormInput } from '@/components/ui/form-input'
import { PrimaryButton } from '@/components/ui/primary-button'
import { assignSlot } from '@/lib/actions/subscriptions'
import { Cliente, CuentaMaestra } from '@/lib/types'

type Props = {
  cuenta: CuentaMaestra
  clientes: Cliente[]
}

function defaultFechaCobro(): string {
  const fecha = new Date()
  fecha.setDate(fecha.getDate() + 30)
  return fecha.toISOString().split('T')[0]
}

export function AssignSlotDialog({ cuenta, clientes }: Props) {
  const [open, setOpen] = useState(false)
  const [clienteId, setClienteId] = useState('')
  const [error, setError] = useState('')
  const [isPending, startTransition] = useTransition()

  const slotsLibres = cuenta.capacidad_total - cuenta.slots_ocupados
  const disabled = slotsLibres === 0

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    if (!clienteId) {
      setError('Selecciona un cliente')
      return
    }
    const form = e.currentTarget
    const data = Object.fromEntries(new FormData(form))
    const precio = parseFloat(data.precio as string)

    if (isNaN(precio) || precio <= 0) {
      setError('Precio inválido')
      return
    }

    startTransition(async () => {
      const result = await assignSlot({
        cliente_id: clienteId,
        cuenta_id: cuenta.id,
        nombre_perfil: data.nombre_perfil as string,
        pin_perfil: (data.pin_perfil as string) || undefined,
        precio_pactado_mensual: precio,
        fecha_proximo_cobro: (data.fecha_proximo_cobro as string) || undefined,
      })
      if (result.error) {
        setError(result.error)
        toast.error('No se pudo asignar', { description: result.error })
      } else {
        toast.success('Slot asignado')
        setOpen(false)
        setClienteId('')
        form.reset()
      }
    })
  }

  return (
    <>
      <PrimaryButton
        variant="secondary"
        size="sm"
        onClick={() => setOpen(true)}
        disabled={disabled}
      >
        Asignar Slot
      </PrimaryButton>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={`Asignar Slot — ${cuenta.proveedor}`}
        description={`${slotsLibres} slot${slotsLibres !== 1 ? 's' : ''} disponible${slotsLibres !== 1 ? 's' : ''}`}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground block">Cliente</label>
            <select
              value={clienteId}
              onChange={e => setClienteId(e.target.value)}
              disabled={isPending}
              className="w-full px-3 py-2 bg-input-background border border-border rounded-lg text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-shadow"
            >
              <option value="">Seleccionar cliente...</option>
              {clientes.map(c => (
                <option key={c.id} value={c.id}>
                  {c.nombre_completo}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormInput
              label="Nombre del perfil"
              name="nombre_perfil"
              required
              disabled={isPending}
            />
            <FormInput
              label="PIN (opcional)"
              name="pin_perfil"
              maxLength={6}
              disabled={isPending}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormInput
              label="Precio mensual (DOP)"
              name="precio"
              type="number"
              min="1"
              step="0.01"
              required
              disabled={isPending}
            />
            <FormInput
              label="Primera fecha de cobro"
              name="fecha_proximo_cobro"
              type="date"
              defaultValue={defaultFechaCobro()}
              required
              disabled={isPending}
            />
          </div>
          <p className="text-xs text-muted-foreground -mt-2">
            El cliente será cobrado automáticamente cada 30 días desde esta fecha.
          </p>
          {error && <p className="text-xs text-destructive">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <PrimaryButton type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
              Cancelar
            </PrimaryButton>
            <PrimaryButton type="submit" size="sm" disabled={isPending}>
              {isPending ? 'Asignando...' : 'Asignar'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>
    </>
  )
}
