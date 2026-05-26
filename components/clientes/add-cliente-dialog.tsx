'use client'

import { useState, useTransition } from 'react'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Modal } from '@/components/ui/modal'
import { FormInput } from '@/components/ui/form-input'
import { PrimaryButton } from '@/components/ui/primary-button'
import { addCliente } from '@/lib/actions/clients'

export function AddClienteDialog() {
  const [open, setOpen] = useState(false)
  const [nombre, setNombre] = useState('')
  const [telefono, setTelefono] = useState('')
  const [diaPago, setDiaPago] = useState('')
  const [error, setError] = useState('')
  const [isPending, startTransition] = useTransition()

  function reset() {
    setNombre('')
    setTelefono('')
    setDiaPago('')
    setError('')
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    startTransition(async () => {
      const result = await addCliente({
        nombre_completo: nombre,
        telefono_whatsapp: telefono,
        dia_pago: diaPago ? parseInt(diaPago) : null,
      })
      if (result.error) {
        setError(result.error)
        toast.error('No se pudo crear el cliente', { description: result.error })
      } else {
        toast.success(`Cliente ${nombre} creado`)
        setOpen(false)
        reset()
      }
    })
  }

  return (
    <>
      <PrimaryButton size="sm" onClick={() => setOpen(true)}>
        <Plus className="w-3.5 h-3.5" />
        Nuevo Cliente
      </PrimaryButton>

      <Modal
        open={open}
        onClose={() => { setOpen(false); reset() }}
        title="Nuevo Cliente"
        description="Registra un cliente nuevo en el sistema."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormInput
            label="Nombre completo"
            value={nombre}
            onChange={e => setNombre(e.target.value)}
            required
            disabled={isPending}
            autoFocus
          />
          <FormInput
            label="WhatsApp (con código de país)"
            placeholder="18091234567"
            value={telefono}
            onChange={e => setTelefono(e.target.value)}
            required
            disabled={isPending}
          />
          <FormInput
            label="Día de pago mensual (1 - 31)"
            placeholder="Ej. 15 o 30"
            value={diaPago}
            onChange={e => setDiaPago(e.target.value)}
            type="number"
            min="1"
            max="31"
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
              {isPending ? 'Guardando...' : 'Crear Cliente'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>
    </>
  )
}
