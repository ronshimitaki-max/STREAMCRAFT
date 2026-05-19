'use client'

import { useState, useTransition } from 'react'
import { motion } from 'motion/react'
import { User, Shield, ShieldCheck, UserCog, Power, PowerOff } from 'lucide-react'
import { toast } from 'sonner'
import { AdminUser, AdminRole } from '@/lib/types'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { setAdminActive, updateAdminRole } from '@/lib/actions/admins'
import { DeleteAdminDialog } from './delete-admin-dialog'

const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.04 } },
}

const fadeUp = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] as const },
  },
}

const roleConfig: Record<
  AdminRole,
  { label: string; icon: typeof Shield; class: string }
> = {
  owner: {
    label: 'Owner',
    icon: ShieldCheck,
    class: 'bg-primary/10 text-primary',
  },
  admin: {
    label: 'Admin',
    icon: Shield,
    class: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  },
  operator: {
    label: 'Operator',
    icon: UserCog,
    class: 'bg-amber-500/10 text-amber-500',
  },
}

type Props = {
  admins: AdminUser[]
  currentAdminId: string
}

export function AdminsList({ admins, currentAdminId }: Props) {
  const [pendingToggle, setPendingToggle] = useState<AdminUser | null>(null)
  const [isPending, startTransition] = useTransition()

  function handleRoleChange(adminId: string, newRole: AdminRole) {
    startTransition(async () => {
      const result = await updateAdminRole(adminId, newRole)
      if (result.error) {
        toast.error('No se pudo cambiar rol', { description: result.error })
      } else {
        toast.success(`Rol actualizado a ${newRole}`)
      }
    })
  }

  function handleConfirmToggle() {
    if (!pendingToggle) return
    const { id, active, email } = pendingToggle
    startTransition(async () => {
      const result = await setAdminActive(id, !active)
      if (result.error) {
        toast.error('Error', { description: result.error })
      } else {
        toast.success(
          active ? `${email} desactivado` : `${email} reactivado`,
        )
      }
      setPendingToggle(null)
    })
  }

  return (
    <>
      <motion.div
        variants={stagger}
        initial="hidden"
        animate="visible"
        className="bg-card border border-border rounded-xl overflow-hidden"
      >
        <div className="hidden md:grid grid-cols-[1fr_auto_auto_auto_auto] gap-4 px-4 py-3 border-b border-border">
          {['Admin', 'Rol', 'Estado', '', ''].map((h, i) => (
            <span
              key={i}
              className="text-xs font-semibold text-muted-foreground uppercase tracking-wider"
            >
              {h}
            </span>
          ))}
        </div>

        <div className="divide-y divide-border">
          {admins.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              No hay admins registrados
            </div>
          ) : (
            admins.map(a => {
              const cfg = roleConfig[a.role]
              const RoleIcon = cfg.icon
              const isSelf = a.id === currentAdminId
              const canModify = !isSelf && a.role !== 'owner'
              return (
                <motion.div
                  key={a.id}
                  variants={fadeUp}
                  className="flex flex-col md:grid md:grid-cols-[1fr_auto_auto_auto_auto] md:items-center px-4 py-3.5 gap-3 md:gap-4 hover:bg-muted/30 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <User className="w-3.5 h-3.5 text-primary" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">
                        {a.nombre ?? a.email}
                        {isSelf && (
                          <span className="ml-1.5 text-xs text-muted-foreground font-normal">
                            (tú)
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">{a.email}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {canModify ? (
                      <>
                        <button
                          onClick={() => handleRoleChange(a.id, 'operator')}
                          disabled={isPending}
                          className={`text-xs font-semibold px-2 py-1 rounded transition-colors cursor-pointer ${
                            a.role === 'operator'
                              ? roleConfig.operator.class
                              : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                          }`}
                        >
                          Op
                        </button>
                        <button
                          onClick={() => handleRoleChange(a.id, 'admin')}
                          disabled={isPending}
                          className={`text-xs font-semibold px-2 py-1 rounded transition-colors cursor-pointer ${
                            a.role === 'admin'
                              ? roleConfig.admin.class
                              : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                          }`}
                        >
                          Admin
                        </button>
                      </>
                    ) : (
                      <span
                        className={`flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${cfg.class}`}
                      >
                        <RoleIcon className="w-3 h-3" />
                        {cfg.label}
                      </span>
                    )}
                  </div>

                  <span
                    className={`text-xs font-semibold px-2.5 py-1 rounded-full w-fit ${
                      a.active
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {a.active ? 'Activo' : 'Inactivo'}
                  </span>

                  {!isSelf ? (
                    <button
                      onClick={() => setPendingToggle(a)}
                      disabled={isPending}
                      title={a.active ? 'Desactivar' : 'Reactivar'}
                      className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                        a.active
                          ? 'text-destructive hover:bg-destructive/10'
                          : 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10'
                      }`}
                    >
                      {a.active ? (
                        <PowerOff className="w-3.5 h-3.5" />
                      ) : (
                        <Power className="w-3.5 h-3.5" />
                      )}
                    </button>
                  ) : (
                    <div className="w-8" />
                  )}

                  {!isSelf ? (
                    <DeleteAdminDialog admin={a} />
                  ) : (
                    <div className="w-8" />
                  )}
                </motion.div>
              )
            })
          )}
        </div>
      </motion.div>

      <ConfirmDialog
        open={pendingToggle !== null}
        onCancel={() => setPendingToggle(null)}
        onConfirm={handleConfirmToggle}
        title={pendingToggle?.active ? '¿Desactivar admin?' : '¿Reactivar admin?'}
        message={
          pendingToggle?.active ? (
            <>
              <strong>{pendingToggle?.email}</strong> ya no podrá iniciar sesión hasta que lo reactives.
            </>
          ) : (
            <>
              <strong>{pendingToggle?.email}</strong> volverá a tener acceso con sus credenciales.
            </>
          )
        }
        confirmLabel={pendingToggle?.active ? 'Desactivar' : 'Reactivar'}
        variant={pendingToggle?.active ? 'danger' : 'info'}
        loading={isPending}
      />
    </>
  )
}
