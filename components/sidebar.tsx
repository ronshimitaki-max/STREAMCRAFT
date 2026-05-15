'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { motion } from 'motion/react'
import { useTheme } from 'next-themes'
import {
  LayoutDashboard,
  Wallet,
  Server,
  FileText,
  ShieldCheck,
  Users,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  Monitor,
  Play,
  LogOut,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { AdminRole } from '@/lib/types'

type NavItem = {
  href: string
  label: string
  icon: typeof LayoutDashboard
  requiresRole?: AdminRole
}

const NAV: NavItem[] = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/clientes', label: 'Billetera & Clientes', icon: Wallet },
  { href: '/inventario', label: 'Inventario', icon: Server },
  { href: '/transacciones', label: 'Transacciones', icon: FileText },
  { href: '/auditoria', label: 'Auditoría', icon: ShieldCheck },
  { href: '/admins', label: 'Admins', icon: Users, requiresRole: 'owner' },
]

const ROLE_RANK: Record<AdminRole, number> = {
  operator: 1,
  admin: 2,
  owner: 3,
}

export function Sidebar({ role }: { role: AdminRole }) {
  const [collapsed, setCollapsed] = useState(false)
  const visibleNav = NAV.filter(
    item => !item.requiresRole || ROLE_RANK[role] >= ROLE_RANK[item.requiresRole],
  )
  const [mounted, setMounted] = useState(false)
  const pathname = usePathname()
  const { theme, setTheme, resolvedTheme } = useTheme()
  const router = useRouter()

  useEffect(() => {
    setMounted(true)
  }, [])

  function cycleTheme() {
    if (theme === 'system') setTheme('dark')
    else if (theme === 'dark') setTheme('light')
    else setTheme('system')
  }

  async function handleLogout() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  const ThemeIcon = !mounted
    ? Monitor
    : theme === 'system'
      ? Monitor
      : resolvedTheme === 'dark'
        ? Sun
        : Moon
  const themeLabel = !mounted
    ? 'Tema'
    : theme === 'system'
      ? 'Tema: Sistema'
      : resolvedTheme === 'dark'
        ? 'Modo Claro'
        : 'Modo Oscuro'

  return (
    <motion.aside
      animate={{ width: collapsed ? 64 : 228 }}
      transition={{ duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
      className="relative flex flex-col h-screen bg-sidebar border-r border-sidebar-border shrink-0 overflow-hidden z-20"
    >
      {/* Logo */}
      <div className="flex items-center h-14 px-4 border-b border-sidebar-border shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="shrink-0 w-7 h-7 rounded-lg bg-primary flex items-center justify-center shadow-md shadow-primary/30">
            <Play className="w-3.5 h-3.5 text-white fill-white" />
          </div>
          <motion.div
            animate={{ opacity: collapsed ? 0 : 1, width: collapsed ? 0 : 'auto' }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden whitespace-nowrap"
          >
            <span className="text-sm font-bold text-sidebar-foreground tracking-tight">
              StreamCraft
            </span>
          </motion.div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-2 space-y-0.5 overflow-hidden">
        {visibleNav.map(item => {
          const Icon = item.icon
          const isActive = pathname === item.href
          return (
            <Link key={item.href} href={item.href} className="block">
              <motion.div
                whileHover={{ x: collapsed ? 0 : 2 }}
                whileTap={{ scale: 0.97 }}
                title={collapsed ? item.label : undefined}
                className={`relative w-full flex items-center gap-3 h-9 px-2.5 rounded-lg cursor-pointer transition-colors ${
                  isActive
                    ? 'bg-sidebar-primary/10 text-sidebar-primary'
                    : 'text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="activeBar"
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 bg-sidebar-primary rounded-full"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  />
                )}
                <Icon className="w-4 h-4 shrink-0" />
                <motion.span
                  animate={{ opacity: collapsed ? 0 : 1, width: collapsed ? 0 : 'auto' }}
                  transition={{ duration: 0.18 }}
                  className="overflow-hidden whitespace-nowrap text-sm"
                >
                  {item.label}
                </motion.span>
              </motion.div>
            </Link>
          )
        })}
      </nav>

      {/* Bottom controls */}
      <div className="p-2 border-t border-sidebar-border space-y-0.5">
        <motion.button
          onClick={cycleTheme}
          whileHover={{ x: collapsed ? 0 : 2 }}
          whileTap={{ scale: 0.97 }}
          title={collapsed ? themeLabel : undefined}
          className="w-full flex items-center gap-3 h-9 px-2.5 rounded-lg text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent transition-colors cursor-pointer"
        >
          <motion.div
            key={mounted ? theme : 'placeholder'}
            initial={mounted ? { rotate: -30, opacity: 0 } : false}
            animate={{ rotate: 0, opacity: 1 }}
            transition={{ duration: 0.25 }}
            className="shrink-0"
          >
            <ThemeIcon className="w-4 h-4" />
          </motion.div>
          <motion.span
            animate={{ opacity: collapsed ? 0 : 1, width: collapsed ? 0 : 'auto' }}
            transition={{ duration: 0.18 }}
            className="overflow-hidden whitespace-nowrap text-sm"
          >
            {themeLabel}
          </motion.span>
        </motion.button>

        <motion.button
          onClick={handleLogout}
          whileHover={{ x: collapsed ? 0 : 2 }}
          whileTap={{ scale: 0.97 }}
          title={collapsed ? 'Cerrar sesión' : undefined}
          className="w-full flex items-center gap-3 h-9 px-2.5 rounded-lg text-sidebar-foreground/60 hover:text-destructive hover:bg-destructive/5 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <motion.span
            animate={{ opacity: collapsed ? 0 : 1, width: collapsed ? 0 : 'auto' }}
            transition={{ duration: 0.18 }}
            className="overflow-hidden whitespace-nowrap text-sm"
          >
            Cerrar sesión
          </motion.span>
        </motion.button>

        <motion.button
          onClick={() => setCollapsed(v => !v)}
          whileTap={{ scale: 0.97 }}
          className="w-full flex items-center gap-3 h-9 px-2.5 rounded-lg text-sidebar-foreground/50 hover:text-sidebar-foreground hover:bg-sidebar-accent transition-colors cursor-pointer"
        >
          {collapsed ? (
            <ChevronRight className="w-4 h-4 shrink-0" />
          ) : (
            <ChevronLeft className="w-4 h-4 shrink-0" />
          )}
          <motion.span
            animate={{ opacity: collapsed ? 0 : 1, width: collapsed ? 0 : 'auto' }}
            transition={{ duration: 0.18 }}
            className="overflow-hidden whitespace-nowrap text-sm"
          >
            Colapsar
          </motion.span>
        </motion.button>
      </div>
    </motion.aside>
  )
}
