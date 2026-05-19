'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { motion } from 'motion/react'
import { Play, LogIn, ShieldAlert } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { FormInput } from '@/components/ui/form-input'
import { PrimaryButton } from '@/components/ui/primary-button'
import {
  checkLoginRateLimit,
  recordLoginAttempt,
} from '@/lib/actions/auth'

function formatRemaining(ms: number): string {
  if (ms <= 0) return 'unos segundos'
  const minutes = Math.floor(ms / 60000)
  const seconds = Math.floor((ms % 60000) / 1000)
  if (minutes >= 1) {
    return `${minutes} min${minutes !== 1 ? 's' : ''}${seconds > 0 ? ` ${seconds}s` : ''}`
  }
  return `${seconds}s`
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginPageInner />
    </Suspense>
  )
}

function LoginPageInner() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [warning, setWarning] = useState('')
  const [loading, setLoading] = useState(false)
  const [blockedUntil, setBlockedUntil] = useState<Date | null>(null)
  const [, setTick] = useState(0)

  // Detectar bounce-back del dashboard (e.g. ?error=unauthorized)
  // El componente NO se re-monta (misma ruta), así que loading queda pegado.
  // Este efecto lo resetea al detectar el parámetro de error.
  useEffect(() => {
    const errorParam = searchParams.get('error')
    if (errorParam === 'unauthorized') {
      setError('Tu cuenta no tiene acceso autorizado.')
      setLoading(false)
      setWarning('')
    }
  }, [searchParams])

  // Re-render cada segundo mientras esté bloqueado para actualizar countdown
  useEffect(() => {
    if (!blockedUntil) return
    const interval = setInterval(() => {
      if (Date.now() >= blockedUntil.getTime()) {
        setBlockedUntil(null)
      } else {
        setTick(t => t + 1)
      }
    }, 1000)
    return () => clearInterval(interval)
  }, [blockedUntil])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setWarning('')
    setLoading(true)

    // 1. Check rate limit antes de intentar
    const limitCheck = await checkLoginRateLimit(email)
    if (limitCheck.blocked && limitCheck.unblockAt) {
      setBlockedUntil(new Date(limitCheck.unblockAt))
      setLoading(false)
      return
    }

    // 2. Intentar el login
    const supabase = createClient()
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    const success = !signInError

    // 3. Registrar el intento (fire-and-forget para no bloquear UI)
    recordLoginAttempt(email, success).catch(() => {})

    if (signInError) {
      const remaining = limitCheck.remainingAttempts - 1
      if (remaining <= 2 && remaining > 0) {
        setWarning(`Te quedan ${remaining} intento${remaining !== 1 ? 's' : ''} antes del bloqueo`)
      }
      setError('Credenciales incorrectas')
      setLoading(false)
      return
    }

    router.push('/')
    router.refresh()
  }

  const isBlocked = blockedUntil !== null && Date.now() < blockedUntil.getTime()
  const remainingMs = blockedUntil ? blockedUntil.getTime() - Date.now() : 0

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
        className="w-full max-w-sm"
      >
        <div className="flex flex-col items-center mb-8 gap-3">
          <motion.div
            initial={{ scale: 0.8, rotate: -10 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ duration: 0.4, delay: 0.1, type: 'spring', stiffness: 200 }}
            className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center shadow-lg shadow-primary/30"
          >
            <Play className="w-5 h-5 text-white fill-white" />
          </motion.div>
          <div className="text-center">
            <h1 className="text-foreground">StreamCraft</h1>
            <p className="text-sm text-muted-foreground mt-1">Panel de administración</p>
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl p-6 shadow-xl shadow-primary/5">
          {isBlocked ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center text-center gap-3 py-6"
            >
              <div className="w-12 h-12 rounded-xl bg-red-500/10 flex items-center justify-center">
                <ShieldAlert className="w-6 h-6 text-red-500" />
              </div>
              <div>
                <h2 className="text-foreground">Acceso bloqueado</h2>
                <p className="text-sm text-muted-foreground mt-2">
                  Demasiados intentos fallidos.
                </p>
                <p className="text-sm font-semibold text-red-500 mt-1 tabular-nums">
                  Intenta de nuevo en {formatRemaining(remainingMs)}
                </p>
              </div>
            </motion.div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <FormInput
                label="Correo"
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                autoComplete="email"
                disabled={loading}
                autoFocus
              />
              <FormInput
                label="Contraseña"
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                disabled={loading}
              />
              {warning && (
                <motion.p
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="text-xs text-amber-500"
                >
                  ⚠ {warning}
                </motion.p>
              )}
              {error && (
                <motion.p
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="text-sm text-destructive"
                >
                  {error}
                </motion.p>
              )}
              <PrimaryButton type="submit" disabled={loading} className="w-full">
                <LogIn className="w-3.5 h-3.5" />
                {loading ? 'Entrando...' : 'Entrar'}
              </PrimaryButton>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  )
}
