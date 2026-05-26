'use client'

import { useState, useTransition } from 'react'
import { motion } from 'motion/react'
import { Pencil } from 'lucide-react'
import { toast } from 'sonner'
import { Modal } from '@/components/ui/modal'
import { FormInput } from '@/components/ui/form-input'
import { PrimaryButton } from '@/components/ui/primary-button'
import { updateCliente } from '@/lib/actions/clients'
import { Cliente, EstadoCliente } from '@/lib/types'

const estados: EstadoCliente[] = ['Activo', 'Moroso', 'Inactivo']

type Props = {
  cliente: Cliente
}

export function EditClienteDialog({ cliente }: Props) {
  const [open, setOpen] = useState(false)
  const [nombre, setNombre] = useState(cliente.nombre_completo)
  const [telefono, setTelefono] = useState(cliente.telefono_whatsapp)
  const [estado, setEstado] = useState<EstadoCliente>(cliente.estado)
  const [diaPago, setDiaPago] = useState(cliente.dia_pago ? String(cliente.dia_pago) : '')
  const [error, setError] = useState('')
  const [isPending, startTransition] = useTransition()

  function reset() {
    setNombre(cliente.nombre_completo)
    setTelefono(cliente.telefono_whatsapp)
    setEstado(cliente.estado)
    setDiaPago(cliente.dia_pago ? String(cliente.dia_pago) : '')
    setError('')
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    startTransition(async () => {
      const result = await updateCliente(cliente.id, {
        nombre_completo: nombre,
        telefono_whatsapp: telefono,
        estado,
        dia_pago: diaPago ? parseInt(diaPago) : null,
      })
      if (result.error) {
        setError(result.error)
        toast.error('No se pudo actualizar', { description: result.error })
      } else {
        toast.success('Cliente actualizado')
        setOpen(false)
      }
    })
  }

  return (
    <>
      <motion.button
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.94 }}
        onClick={() => setOpen(true)}
        title="Editar cliente"
        className="w-9 h-9 rounded-lg bg-muted text-muted-foreground hover:text-foreground hover:bg-accent flex items-center justify-center transition-colors cursor-pointer"
      >
        <Pencil className="w-3.5 h-3.5" />
      </motion.button>

      <Modal
        open={open}
        onClose={() => {
          setOpen(false)
          reset()
        }}
        title="Editar Cliente"
        description={cliente.nombre_completo}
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
            label="WhatsApp"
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
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground block">Estado</label>
            <div className="flex gap-2">
              {estados.map(e => (
                <button
                  key={e}
                  type="button"
                  onClick={() => setEstado(e)}
                  disabled={isPending}
                  className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    estado === e
                      ? e === 'Activo'
                        ? 'bg-emerald-500 text-white'
                        : e === 'Moroso'
                          ? 'bg-red-500 text-white'
                          : 'bg-muted-foreground text-background'
                      : 'bg-muted text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {e}
                </button>
              ))}
            </div>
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
              {isPending ? 'Guardando...' : 'Guardar cambios'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>
    </>
  )
}
