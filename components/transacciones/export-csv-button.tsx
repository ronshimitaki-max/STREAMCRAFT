'use client'

import { useSearchParams } from 'next/navigation'
import { motion } from 'motion/react'
import { Download } from 'lucide-react'

export function ExportCsvButton() {
  const searchParams = useSearchParams()
  const queryString = searchParams.toString()
  const href = queryString
    ? `/api/transacciones/export?${queryString}`
    : '/api/transacciones/export'

  return (
    <motion.a
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.96 }}
      href={href}
      download
      className="flex items-center gap-2 px-3 py-2 bg-card border border-border text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg text-sm font-semibold transition-colors cursor-pointer shrink-0"
    >
      <Download className="w-3.5 h-3.5" />
      Exportar CSV
    </motion.a>
  )
}
