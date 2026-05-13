'use client'

import { useState, useTransition } from 'react'
import { motion } from 'motion/react'
import { Pencil } from 'lucide-react'
import { toast } from 'sonner'
import { Modal } from '@/components/ui/modal'
import { FormInput } from '@/components/ui/form-input'
import { PrimaryButton } from '@/components/ui/primary-button'
import { updateCuenta } from '@/lib/actions/cuentas'
import { CuentaMaestra } from '@/lib/types'

type Props = {
  cuenta: CuentaMaestra
}

export function EditCuentaDialog({ cuenta }: Props) {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState('')
  const [isPending, startTransition] = useTransition()

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    const form = e.currentTarget
    const data = Object.fromEntries(new FormData(form))

    const payload: Parameters<typeof updateCuenta>[1] = {
      proveedor: data.proveedor as string,
      correo_acceso: data.correo_acceso as string,
      capacidad_total: parseInt(data.capacidad_total as string),
      costo_operativo_mensual: parseFloat(data.costo_operativo_mensual as string),
      fecha_proxima_renovacion: data.fecha_proxima_renovacion as string,
    }
    // Solo actualiza password si el campo no está vacío
    const passwordNuevo = (data.password_acceso as string).trim()
    if (passwordNuevo) payload.password_acceso = passwordNuevo

    startTransition(async () => {
      const result = await updateCuenta(cuenta.id, payload)
      if (result.error) {
        setError(result.error)
        toast.error('No se pudo actualizar', { description: result.error })
      } else {
        toast.success(`Cuenta ${data.proveedor} actualizada`)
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
        title="Editar cuenta"
        className="w-7 h-7 rounded-lg bg-muted text-muted-foreground hover:text-foreground hover:bg-accent flex items-center justify-center transition-colors cursor-pointer"
      >
        <Pencil className="w-3 h-3" />
      </motion.button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Editar Cuenta Maestra"
        description={cuenta.proveedor}
        width="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <FormInput
              label="Proveedor"
              name="proveedor"
              defaultValue={cuenta.proveedor}
              required
              disabled={isPending}
            />
            <FormInput
              label="Pantallas"
              name="capacidad_total"
              type="number"
              min={cuenta.slots_ocupados.toString()}
              max="10"
              defaultValue={cuenta.capacidad_total.toString()}
              required
              disabled={isPending}
            />
          </div>
          <FormInput
            label="Correo de acceso"
            name="correo_acceso"
            type="email"
            defaultValue={cuenta.correo_acceso}
            required
            disabled={isPending}
          />
          <FormInput
            label="Contraseña"
            name="password_acceso"
            type="password"
            placeholder="Dejar vacío para no cambiar"
            disabled={isPending}
          />
          <div className="grid grid-cols-2 gap-3">
            <FormInput
              label="Costo mensual (DOP)"
              name="costo_operativo_mensual"
              type="number"
              min="0"
              step="0.01"
              defaultValue={cuenta.costo_operativo_mensual.toString()}
              required
              disabled={isPending}
            />
            <FormInput
              label="Próxima renovación"
              name="fecha_proxima_renovacion"
              type="date"
              defaultValue={cuenta.fecha_proxima_renovacion}
              required
              disabled={isPending}
            />
          </div>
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
              {isPending ? 'Guardando...' : 'Guardar cambios'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>
    </>
  )
}
