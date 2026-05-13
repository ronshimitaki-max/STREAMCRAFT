'use client'

import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'motion/react'
import { AlertTriangle, type LucideIcon } from 'lucide-react'
import { PrimaryButton } from './primary-button'

type Variant = 'danger' | 'warning' | 'info'

type Props = {
  open: boolean
  onCancel: () => void
  onConfirm: () => void
  title: string
  message: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  variant?: Variant
  loading?: boolean
  icon?: LucideIcon
}

const variantConfig: Record<
  Variant,
  { iconColor: string; iconBg: string; buttonVariant: 'destructive' | 'primary' }
> = {
  danger: {
    iconColor: 'text-red-500',
    iconBg: 'bg-red-500/10',
    buttonVariant: 'destructive',
  },
  warning: {
    iconColor: 'text-amber-500',
    iconBg: 'bg-amber-500/10',
    buttonVariant: 'primary',
  },
  info: {
    iconColor: 'text-primary',
    iconBg: 'bg-primary/10',
    buttonVariant: 'primary',
  },
}

export function ConfirmDialog({
  open,
  onCancel,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  variant = 'danger',
  loading = false,
  icon: Icon = AlertTriangle,
}: Props) {
  const cfg = variantConfig[variant]

  useEffect(() => {
    if (!open) return
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) onCancel()
    }
    document.addEventListener('keydown', handleEsc)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handleEsc)
      document.body.style.overflow = ''
    }
  }, [open, onCancel, loading])

  if (typeof window === 'undefined') return null

  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
            onClick={loading ? undefined : onCancel}
          />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.18, ease: [0.25, 0.46, 0.45, 0.94] }}
              className="pointer-events-auto w-full max-w-sm bg-card border border-border rounded-xl shadow-2xl overflow-hidden"
              onClick={e => e.stopPropagation()}
            >
              <div className="p-5">
                <div className="flex items-start gap-4">
                  <div
                    className={`shrink-0 w-10 h-10 rounded-xl flex items-center justify-center ${cfg.iconBg}`}
                  >
                    <Icon className={`w-5 h-5 ${cfg.iconColor}`} />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-foreground tracking-tight">
                      {title}
                    </h2>
                    <div className="text-sm text-muted-foreground mt-1.5">{message}</div>
                  </div>
                </div>

                <div className="flex justify-end gap-2 mt-5">
                  <PrimaryButton
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={onCancel}
                    disabled={loading}
                  >
                    {cancelLabel}
                  </PrimaryButton>
                  <PrimaryButton
                    type="button"
                    variant={cfg.buttonVariant}
                    size="sm"
                    onClick={onConfirm}
                    disabled={loading}
                  >
                    {loading ? 'Procesando...' : confirmLabel}
                  </PrimaryButton>
                </div>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>,
    document.body,
  )
}
