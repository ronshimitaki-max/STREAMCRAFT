'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'motion/react'
import { Play, LogIn } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { FormInput } from '@/components/ui/form-input'
import { PrimaryButton } from '@/components/ui/primary-button'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)

    const supabase = createClient()
    const { error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      setError('Credenciales incorrectas')
      setLoading(false)
      return
    }

    router.push('/')
    router.refresh()
  }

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
        </div>
      </motion.div>
    </div>
  )
}
