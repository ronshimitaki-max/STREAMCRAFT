'use client'

import { motion } from 'motion/react'
import {
  UserPlus,
  UserCog,
  UserMinus,
  Wallet,
  Clock,
  Ban,
  Server,
  Pencil,
  Trash2,
  Link2,
  UserX,
  Play,
  CheckCircle2,
  Zap,
  Key,
  Shield,
  ShieldOff,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react'
import { AdminAction, AdminActionType } from '@/lib/types'

const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.03 } },
}

const fadeUp = {
  hidden: { opacity: 0, y: 8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.25, ease: [0.25, 0.46, 0.45, 0.94] as const },
  },
}

const actionConfig: Record<
  AdminActionType,
  { label: string; icon: LucideIcon; color: string }
> = {
  cliente_creado: { label: 'Cliente creado', icon: UserPlus, color: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' },
  cliente_editado: { label: 'Cliente editado', icon: UserCog, color: 'bg-primary/10 text-primary' },
  cliente_eliminado: { label: 'Cliente eliminado', icon: UserMinus, color: 'bg-red-500/10 text-red-500' },
  recarga_aprobada: { label: 'Recarga aprobada', icon: Wallet, color: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' },
  recarga_pendiente_creada: { label: 'Recarga pendiente', icon: Clock, color: 'bg-amber-500/10 text-amber-500' },
  recarga_rechazada: { label: 'Recarga rechazada', icon: Ban, color: 'bg-red-500/10 text-red-500' },
  cuenta_creada: { label: 'Cuenta creada', icon: Server, color: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' },
  cuenta_editada: { label: 'Cuenta editada', icon: Pencil, color: 'bg-primary/10 text-primary' },
  cuenta_eliminada: { label: 'Cuenta eliminada', icon: Trash2, color: 'bg-red-500/10 text-red-500' },
  slot_asignado: { label: 'Slot asignado', icon: Link2, color: 'bg-primary/10 text-primary' },
  suscripcion_suspendida: { label: 'Suspendida', icon: UserX, color: 'bg-red-500/10 text-red-500' },
  suscripcion_reactivada: { label: 'Reactivada', icon: Play, color: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' },
  corte_confirmado: { label: 'Corte confirmado', icon: CheckCircle2, color: 'bg-amber-500/10 text-amber-500' },
  cobro_manual_ejecutado: { label: 'Cobro ejecutado', icon: Zap, color: 'bg-primary/10 text-primary' },
  password_revelada: { label: 'Contraseña revelada', icon: Key, color: 'bg-orange-500/10 text-orange-500' },
  admin_creado: { label: 'Admin creado', icon: ShieldCheck, color: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' },
  admin_editado: { label: 'Admin editado', icon: Shield, color: 'bg-primary/10 text-primary' },
  admin_eliminado: { label: 'Admin eliminado', icon: Trash2, color: 'bg-red-500/10 text-red-500' },
  admin_desactivado: { label: 'Admin desactivado', icon: ShieldOff, color: 'bg-amber-500/10 text-amber-500' },
  admin_reactivado: { label: 'Admin reactivado', icon: Shield, color: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' },
}

type Props = {
  actions: AdminAction[]
  empty: string
}

export function AuditList({ actions, empty }: Props) {
  return (
    <motion.div
      variants={stagger}
      initial="hidden"
      animate="visible"
      className="bg-card border border-border rounded-xl overflow-hidden"
    >
      <div className="hidden md:grid grid-cols-[auto_1fr_auto_auto] gap-4 px-4 py-3 border-b border-border">
        {['Acción', 'Descripción', 'Admin', 'Fecha'].map(h => (
          <span
            key={h}
            className="text-xs font-semibold text-muted-foreground uppercase tracking-wider"
          >
            {h}
          </span>
        ))}
      </div>

      <div className="divide-y divide-border">
        {actions.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">{empty}</div>
        ) : (
          actions.map(a => {
            const cfg = actionConfig[a.action]
            const Icon = cfg?.icon ?? Pencil
            return (
              <motion.div
                key={a.id}
                variants={fadeUp}
                className="flex flex-col md:grid md:grid-cols-[auto_1fr_auto_auto] md:items-center px-4 py-3.5 gap-2 md:gap-4 hover:bg-muted/30 transition-colors"
              >
                <div
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold w-fit ${cfg?.color ?? 'bg-muted text-muted-foreground'}`}
                >
                  <Icon className="w-3 h-3" />
                  {cfg?.label ?? a.action}
                </div>
                <p className="text-sm text-foreground">{a.description}</p>
                <p className="text-xs text-muted-foreground truncate max-w-[140px]">
                  {a.admin_email ?? '—'}
                </p>
                <p className="text-xs text-muted-foreground whitespace-nowrap">
                  {new Date(a.created_at).toLocaleString('es-DO', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </motion.div>
            )
          })
        )}
      </div>
    </motion.div>
  )
}
