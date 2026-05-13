'use client'

import { useState, useTransition } from 'react'
import { motion } from 'motion/react'
import { useRouter } from 'next/navigation'
import { Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { deleteCliente } from '@/lib/actions/clients'
import { Cliente } from '@/lib/types'

type Props = {
  cliente: Cliente
}

export function DeleteClienteButton({ cliente }: Props) {
  const [open, setOpen] = useState(false)
  const [isPending, startTransition] = useTransition()
  const router = useRouter()

  function handleConfirm() {
    startTransition(async () => {
      const result = await deleteCliente(cliente.id)
      if (result.error) {
        toast.error('No se puede eliminar', { description: result.error })
        setOpen(false)
        return
      }
      toast.success(`${cliente.nombre_completo} eliminado`)
      setOpen(false)
      router.push('/clientes')
    })
  }

  return (
    <>
      <motion.button
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.94 }}
        onClick={() => setOpen(true)}
        title="Eliminar cliente"
        className="w-9 h-9 rounded-lg bg-destructive/10 text-destructive hover:bg-destructive hover:text-white flex items-center justify-center transition-colors cursor-pointer"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </motion.button>

      <ConfirmDialog
        open={open}
        onCancel={() => setOpen(false)}
        onConfirm={handleConfirm}
        title="¿Eliminar cliente?"
        message={
          <>
            Vas a eliminar permanentemente a <strong>{cliente.nombre_completo}</strong>.
            <br /><br />
            Solo funciona si el cliente <strong>no tiene historial</strong> (sin suscripciones ni transacciones). Si tiene historial, recibirás un mensaje sugiriendo marcarlo como <strong>Inactivo</strong> para preservar la auditoría.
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
