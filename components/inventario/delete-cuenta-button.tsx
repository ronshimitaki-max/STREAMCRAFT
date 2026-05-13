'use client'

import { useState, useTransition } from 'react'
import { motion } from 'motion/react'
import { Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { deleteCuenta } from '@/lib/actions/cuentas'
import { CuentaMaestra } from '@/lib/types'

type Props = {
  cuenta: CuentaMaestra
}

export function DeleteCuentaButton({ cuenta }: Props) {
  const [open, setOpen] = useState(false)
  const [isPending, startTransition] = useTransition()

  function handleConfirm() {
    startTransition(async () => {
      const result = await deleteCuenta(cuenta.id)
      if (result.error) {
        toast.error('No se puede eliminar', { description: result.error })
        setOpen(false)
        return
      }
      toast.success(`Cuenta ${cuenta.proveedor} eliminada`)
      setOpen(false)
    })
  }

  return (
    <>
      <motion.button
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.94 }}
        onClick={() => setOpen(true)}
        title="Eliminar cuenta"
        className="w-7 h-7 rounded-lg bg-destructive/10 text-destructive hover:bg-destructive hover:text-white flex items-center justify-center transition-colors cursor-pointer"
      >
        <Trash2 className="w-3 h-3" />
      </motion.button>

      <ConfirmDialog
        open={open}
        onCancel={() => setOpen(false)}
        onConfirm={handleConfirm}
        title="¿Eliminar cuenta maestra?"
        message={
          <>
            Vas a eliminar la cuenta <strong>{cuenta.proveedor}</strong> ({cuenta.correo_acceso}).
            <br /><br />
            Solo funciona si la cuenta <strong>no tiene suscripciones activas</strong>. Las suspendidas no bloquean la eliminación, pero pierdes el historial de slots.
          </>
        }
        confirmLabel="Eliminar permanentemente"
        variant="danger"
        loading={isPending}
        icon={Trash2}
      />
    </>
  )
}
