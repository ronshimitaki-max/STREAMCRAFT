'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { motion } from 'motion/react'
import { Search, X } from 'lucide-react'
import { AdminActionType } from '@/lib/types'

const ACTION_OPTIONS: { id: 'Todas' | AdminActionType; label: string }[] = [
  { id: 'Todas', label: 'Todas' },
  { id: 'recarga_aprobada', label: 'Recargas aprobadas' },
  { id: 'recarga_pendiente_creada', label: 'Recargas pendientes' },
  { id: 'recarga_rechazada', label: 'Recargas rechazadas' },
  { id: 'cobro_manual_ejecutado', label: 'Cobros' },
  { id: 'corte_confirmado', label: 'Cortes' },
  { id: 'suscripcion_suspendida', label: 'Suspensiones' },
  { id: 'suscripcion_reactivada', label: 'Reactivaciones' },
  { id: 'slot_asignado', label: 'Slots asignados' },
  { id: 'cliente_creado', label: 'Clientes creados' },
  { id: 'cliente_editado', label: 'Clientes editados' },
  { id: 'cliente_eliminado', label: 'Clientes eliminados' },
  { id: 'cuenta_creada', label: 'Cuentas creadas' },
  { id: 'cuenta_editada', label: 'Cuentas editadas' },
  { id: 'cuenta_eliminada', label: 'Cuentas eliminadas' },
  { id: 'password_revelada', label: 'Contraseñas reveladas' },
  { id: 'admin_creado', label: 'Admins creados' },
  { id: 'admin_editado', label: 'Admins editados' },
  { id: 'admin_eliminado', label: 'Admins eliminados' },
  { id: 'admin_desactivado', label: 'Admins desactivados' },
  { id: 'admin_reactivado', label: 'Admins reactivados' },
]

type Props = {
  currentQuery: string
  currentAction: 'Todas' | AdminActionType
}

export function AuditFilters({ currentQuery, currentAction }: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [value, setValue] = useState(currentQuery)
  const [, startTransition] = useTransition()
  const debounceRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    setValue(currentQuery)
  }, [currentQuery])

  function updateUrl(updates: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString())
    for (const [key, val] of Object.entries(updates)) {
      if (val === null || val === '') params.delete(key)
      else params.set(key, val)
    }
    params.delete('page')
    const qs = params.toString()
    startTransition(() => {
      router.push(qs ? `${pathname}?${qs}` : pathname)
    })
  }

  function handleSearchChange(newVal: string) {
    setValue(newVal)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      updateUrl({ q: newVal })
    }, 300)
  }

  function clearSearch() {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    setValue('')
    updateUrl({ q: null })
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.1 }}
      className="space-y-3"
    >
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          value={value}
          onChange={e => handleSearchChange(e.target.value)}
          placeholder="Buscar en descripción..."
          className="w-full pl-10 pr-9 py-2.5 bg-card border border-border rounded-xl text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-shadow"
        />
        {value && (
          <button
            onClick={clearSearch}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="flex gap-1.5 flex-wrap">
        {ACTION_OPTIONS.map(f => (
          <motion.button
            key={f.id}
            whileTap={{ scale: 0.95 }}
            onClick={() => updateUrl({ action: f.id === 'Todas' ? null : f.id })}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              currentAction === f.id
                ? 'bg-primary text-primary-foreground'
                : 'bg-card border border-border text-muted-foreground hover:text-foreground hover:bg-muted'
            }`}
          >
            {f.label}
          </motion.button>
        ))}
      </div>
    </motion.div>
  )
}
