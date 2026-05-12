'use client'

import { useTransition } from 'react'
import { motion } from 'motion/react'
import { Zap } from 'lucide-react'
import { toast } from 'sonner'
import { executeManualBilling } from '@/lib/actions/billing'

export function ExecuteBillingButton() {
  const [isPending, startTransition] = useTransition()

  function handleClick() {
    startTransition(async () => {
      const result = await executeManualBilling()
      if (result.error) {
        toast.error('Error al ejecutar cobro', { description: result.error })
        return
      }
      if (result.total === 0) {
        toast.info('Sin suscripciones por cobrar', {
          description: 'No hay nada vencido para hoy.',
        })
        return
      }
      toast.success('Ciclo ejecutado', {
        description: `${result.cobrados} cobradas · ${result.suspendidos} suspendidas${
          result.errores ? ` · ${result.errores} errores` : ''
        }`,
      })
    })
  }

  return (
    <motion.button
      whileHover={{ scale: isPending ? 1 : 1.03 }}
      whileTap={{ scale: 0.96 }}
      onClick={handleClick}
      disabled={isPending}
      className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-semibold hover:bg-primary/90 transition-colors shadow-md shadow-primary/20 cursor-pointer shrink-0 disabled:opacity-60 disabled:cursor-not-allowed"
    >
      <Zap className={`w-3.5 h-3.5 ${isPending ? 'animate-pulse' : ''}`} />
      {isPending ? 'Ejecutando...' : 'Ejecutar Cobro'}
    </motion.button>
  )
}
