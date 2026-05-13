'use client'

import { useState, useTransition } from 'react'
import { motion } from 'motion/react'
import { Zap } from 'lucide-react'
import { toast } from 'sonner'
import { executeManualBilling } from '@/lib/actions/billing'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'

export function ExecuteBillingButton() {
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [isPending, startTransition] = useTransition()

  function handleConfirm() {
    startTransition(async () => {
      const result = await executeManualBilling()
      if (result.error) {
        toast.error('Error al ejecutar cobro', { description: result.error })
        setConfirmOpen(false)
        return
      }
      if (result.total === 0) {
        toast.info('Sin suscripciones por cobrar', {
          description: 'No hay nada vencido para hoy.',
        })
        setConfirmOpen(false)
        return
      }
      toast.success('Ciclo ejecutado', {
        description: `${result.cobrados} cobradas · ${result.suspendidos} suspendidas${
          result.errores ? ` · ${result.errores} errores` : ''
        }`,
      })
      setConfirmOpen(false)
    })
  }

  return (
    <>
      <motion.button
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.96 }}
        onClick={() => setConfirmOpen(true)}
        className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-semibold hover:bg-primary/90 transition-colors shadow-md shadow-primary/20 cursor-pointer shrink-0"
      >
        <Zap className="w-3.5 h-3.5" />
        Ejecutar Cobro
      </motion.button>

      <ConfirmDialog
        open={confirmOpen}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={handleConfirm}
        title="¿Ejecutar ciclo de cobro?"
        message={
          <>
            Esto descontará el precio mensual del saldo de <strong>todos los clientes con suscripciones vencidas hoy</strong>. Los que no tengan saldo suficiente quedarán suspendidos automáticamente.
            <br /><br />
            Esta acción no se puede deshacer fácilmente (cada transacción queda en el libro mayor).
          </>
        }
        confirmLabel="Sí, ejecutar cobro"
        cancelLabel="Cancelar"
        variant="warning"
        loading={isPending}
        icon={Zap}
      />
    </>
  )
}
