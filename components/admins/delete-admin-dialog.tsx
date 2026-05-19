'use client'

import { useState, useTransition } from 'react'
import { motion } from 'motion/react'
import { Trash2, AlertTriangle } from 'lucide-react'
import { toast } from 'sonner'
import { Modal } from '@/components/ui/modal'
import { FormInput } from '@/components/ui/form-input'
import { PrimaryButton } from '@/components/ui/primary-button'
import { deleteAdmin } from '@/lib/actions/admins'
import { AdminUser } from '@/lib/types'

type Props = {
  admin: AdminUser
}

export function DeleteAdminDialog({ admin }: Props) {
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState('')
  const [error, setError] = useState('')
  const [isPending, startTransition] = useTransition()

  const emailMatches = typed.toLowerCase().trim() === admin.email.toLowerCase().trim()

  function reset() {
    setTyped('')
    setError('')
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!emailMatches) {
      setError('El correo no coincide')
      return
    }
    startTransition(async () => {
      const result = await deleteAdmin({
        adminId: admin.id,
        confirmEmail: typed,
      })
      if (result.error) {
        setError(result.error)
        toast.error('No se pudo eliminar', { description: result.error })
      } else {
        toast.success(`${admin.email} eliminado permanentemente`)
        setOpen(false)
        reset()
      }
    })
  }

  return (
    <>
      <motion.button
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.94 }}
        onClick={() => setOpen(true)}
        title="Eliminar permanentemente"
        className="w-8 h-8 rounded-lg bg-destructive/10 text-destructive hover:bg-destructive hover:text-white flex items-center justify-center transition-colors cursor-pointer"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </motion.button>

      <Modal
        open={open}
        onClose={() => {
          setOpen(false)
          reset()
        }}
        title="Eliminar admin permanentemente"
        description="Esta acción NO se puede deshacer"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-3 flex gap-2.5">
            <AlertTriangle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
            <div className="text-xs text-foreground space-y-1">
              <p>
                Vas a eliminar a <strong className="text-destructive">{admin.email}</strong>{' '}
                ({admin.role}).
              </p>
              <p className="text-muted-foreground">
                Se borra de Supabase Auth y deja de poder iniciar sesión. La auditoría de sus
                acciones pasadas se preserva (el email queda como snapshot).
              </p>
            </div>
          </div>

          <FormInput
            label={`Escribe "${admin.email}" para confirmar`}
            value={typed}
            onChange={e => setTyped(e.target.value)}
            placeholder={admin.email}
            autoFocus
            disabled={isPending}
            autoComplete="off"
          />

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
              disabled={isPending}
            >
              Cancelar
            </PrimaryButton>
            <PrimaryButton
              type="submit"
              variant="destructive"
              size="sm"
              disabled={isPending || !emailMatches}
            >
              {isPending ? 'Eliminando...' : 'Eliminar permanentemente'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>
    </>
  )
}
