'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { motion } from 'motion/react'
import { Search, X } from 'lucide-react'
import { TipoMovimiento } from '@/lib/types'

type FiltroOption = 'Todos' | TipoMovimiento

const filters: { id: FiltroOption; label: string }[] = [
  { id: 'Todos', label: 'Todos' },
  { id: 'Recarga', label: 'Recargas' },
  { id: 'Consumo_Servicio', label: 'Consumos' },
  { id: 'Ajuste_Penalidad', label: 'Penalidades' },
]

type Props = {
  currentQuery: string
  currentTipo: FiltroOption
}

export function TransactionsFilters({ currentQuery, currentTipo }: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [value, setValue] = useState(currentQuery)
  const [, startTransition] = useTransition()
  const debounceRef = useRef<NodeJS.Timeout | null>(null)

  // Sincroniza si la URL cambia desde afuera
  useEffect(() => {
    setValue(currentQuery)
  }, [currentQuery])

  function updateUrl(updates: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString())
    for (const [key, val] of Object.entries(updates)) {
      if (val === null || val === '') params.delete(key)
      else params.set(key, val)
    }
    // Cualquier cambio de filtro resetea página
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
      className="flex flex-col sm:flex-row gap-3"
    >
      <div className="relative flex-1">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          value={value}
          onChange={e => handleSearchChange(e.target.value)}
          placeholder="Buscar por nombre de cliente..."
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
      <div className="flex gap-1.5 overflow-x-auto">
        {filters.map(f => (
          <motion.button
            key={f.id}
            whileTap={{ scale: 0.95 }}
            onClick={() => updateUrl({ tipo: f.id === 'Todos' ? null : f.id })}
            className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              currentTipo === f.id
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
