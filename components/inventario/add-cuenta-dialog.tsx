'use client'

import { useState, useTransition } from 'react'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Modal } from '@/components/ui/modal'
import { FormInput } from '@/components/ui/form-input'
import { PrimaryButton } from '@/components/ui/primary-button'
import { addCuenta } from '@/lib/actions/cuentas'

export function AddCuentaDialog() {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState('')
  const [isPending, startTransition] = useTransition()

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    const form = e.currentTarget
    const data = Object.fromEntries(new FormData(form))

    startTransition(async () => {
      const result = await addCuenta({
        proveedor: data.proveedor as string,
        correo_acceso: data.correo_acceso as string,
        password_acceso: data.password_acceso as string,
        capacidad_total: parseInt(data.capacidad_total as string),
        costo_operativo_mensual: parseFloat(data.costo_operativo_mensual as string),
        fecha_proxima_renovacion: data.fecha_proxima_renovacion as string,
      })
      if (result.error) {
        setError(result.error)
        toast.error('No se pudo crear la cuenta', { description: result.error })
      } else {
        toast.success(`Cuenta ${data.proveedor} agregada`)
        setOpen(false)
        form.reset()
      }
    })
  }

  return (
    <>
      <PrimaryButton size="sm" onClick={() => setOpen(true)}>
        <Plus className="w-3.5 h-3.5" />
        Nueva Cuenta
      </PrimaryButton>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Nueva Cuenta Maestra"
        description="Registra una nueva cuenta que comprar al proveedor."
        width="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <FormInput
              label="Proveedor"
              name="proveedor"
              placeholder="Netflix"
              required
              disabled={isPending}
            />
            <FormInput
              label="Pantallas"
              name="capacidad_total"
              type="number"
              min="1"
              max="10"
              required
              disabled={isPending}
            />
          </div>
          <FormInput
            label="Correo de acceso"
            name="correo_acceso"
            type="email"
            required
            disabled={isPending}
          />
          <FormInput
            label="Contraseña"
            name="password_acceso"
            type="password"
            required
            disabled={isPending}
          />
          <div className="grid grid-cols-2 gap-3">
            <FormInput
              label="Costo mensual (DOP)"
              name="costo_operativo_mensual"
              type="number"
              min="0"
              step="0.01"
              required
              disabled={isPending}
            />
            <FormInput
              label="Próxima renovación"
              name="fecha_proxima_renovacion"
              type="date"
              required
              disabled={isPending}
            />
          </div>
          {error && <p className="text-xs text-destructive">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <PrimaryButton type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
              Cancelar
            </PrimaryButton>
            <PrimaryButton type="submit" size="sm" disabled={isPending}>
              {isPending ? 'Guardando...' : 'Crear Cuenta'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>
    </>
  )
}
