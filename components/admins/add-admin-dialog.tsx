'use client'

import { useState, useTransition } from 'react'
import { UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import { Modal } from '@/components/ui/modal'
import { FormInput } from '@/components/ui/form-input'
import { PrimaryButton } from '@/components/ui/primary-button'
import { addAdmin } from '@/lib/actions/admins'

export function AddAdminDialog() {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState('')
  const [role, setRole] = useState<'admin' | 'operator'>('operator')
  const [isPending, startTransition] = useTransition()

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    const form = e.currentTarget
    const data = Object.fromEntries(new FormData(form))

    startTransition(async () => {
      const result = await addAdmin({
        email: data.email as string,
        nombre: data.nombre as string,
        password: data.password as string,
        role,
      })
      if (result.error) {
        setError(result.error)
        toast.error('No se pudo crear', { description: result.error })
      } else {
        toast.success(`Admin ${data.email} creado como ${role}`)
        setOpen(false)
        form.reset()
        setRole('operator')
      }
    })
  }

  return (
    <>
      <PrimaryButton size="sm" onClick={() => setOpen(true)}>
        <UserPlus className="w-3.5 h-3.5" />
        Nuevo Admin
      </PrimaryButton>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Nuevo Administrador"
        description="Crea un usuario con acceso al sistema."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormInput
            label="Nombre"
            name="nombre"
            required
            disabled={isPending}
            autoFocus
          />
          <FormInput
            label="Correo (será su login)"
            name="email"
            type="email"
            required
            disabled={isPending}
          />
          <FormInput
            label="Contraseña inicial"
            name="password"
            type="password"
            minLength={8}
            placeholder="Mínimo 8 caracteres"
            required
            disabled={isPending}
          />

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground block">Rol</label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setRole('operator')}
                disabled={isPending}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  role === 'operator'
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground hover:text-foreground'
                }`}
              >
                Operator
              </button>
              <button
                type="button"
                onClick={() => setRole('admin')}
                disabled={isPending}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  role === 'admin'
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground hover:text-foreground'
                }`}
              >
                Admin
              </button>
            </div>
            <p className="text-xs text-muted-foreground">
              {role === 'admin'
                ? 'Admin: todo excepto eliminar cuentas maestras y gestionar admins.'
                : 'Operator: solo recargas, cortes, validaciones. Lectura del resto.'}
            </p>
          </div>

          {error && <p className="text-xs text-destructive">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <PrimaryButton type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
              Cancelar
            </PrimaryButton>
            <PrimaryButton type="submit" size="sm" disabled={isPending}>
              {isPending ? 'Creando...' : 'Crear Admin'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>
    </>
  )
}
