'use server'

import { headers } from 'next/headers'
import { createAdminClient } from '@/lib/supabase/admin'

const EMAIL_LIMIT = 5 // intentos fallidos por email en 15 min
const IP_LIMIT = 20 // intentos fallidos por IP en 15 min
const WINDOW_MINUTES = 15

async function getClientIp(): Promise<string> {
  const h = await headers()
  const xff = h.get('x-forwarded-for')
  if (xff) return xff.split(',')[0].trim()
  const xri = h.get('x-real-ip')
  if (xri) return xri.trim()
  return 'unknown'
}

export async function checkLoginRateLimit(email: string): Promise<{
  blocked: boolean
  remainingAttempts: number
  unblockAt: string | null
}> {
  if (!email || email.length < 3) {
    return { blocked: false, remainingAttempts: EMAIL_LIMIT, unblockAt: null }
  }

  const supabase = createAdminClient()
  const ip = await getClientIp()
  const cutoff = new Date(Date.now() - WINDOW_MINUTES * 60 * 1000).toISOString()
  const normalizedEmail = email.toLowerCase().trim()

  const [{ count: emailFails }, { count: ipFails }] = await Promise.all([
    supabase
      .from('login_attempts')
      .select('*', { count: 'exact', head: true })
      .eq('email', normalizedEmail)
      .eq('success', false)
      .gte('created_at', cutoff),
    supabase
      .from('login_attempts')
      .select('*', { count: 'exact', head: true })
      .eq('ip_address', ip)
      .eq('success', false)
      .gte('created_at', cutoff),
  ])

  const emailCount = emailFails ?? 0
  const ipCount = ipFails ?? 0
  const isBlocked = emailCount >= EMAIL_LIMIT || ipCount >= IP_LIMIT

  let unblockAt: string | null = null
  if (isBlocked) {
    // Calcular cuándo se desbloquea: cuando el intento más viejo de la ventana expira
    const { data: oldest } = await supabase
      .from('login_attempts')
      .select('created_at')
      .or(`email.eq.${normalizedEmail},ip_address.eq.${ip}`)
      .eq('success', false)
      .gte('created_at', cutoff)
      .order('created_at', { ascending: true })
      .limit(1)

    if (oldest && oldest.length > 0) {
      unblockAt = new Date(
        new Date(oldest[0].created_at).getTime() + WINDOW_MINUTES * 60 * 1000,
      ).toISOString()
    } else {
      unblockAt = new Date(Date.now() + WINDOW_MINUTES * 60 * 1000).toISOString()
    }
  }

  return {
    blocked: isBlocked,
    remainingAttempts: Math.max(0, EMAIL_LIMIT - emailCount),
    unblockAt,
  }
}

export async function recordLoginAttempt(
  email: string,
  success: boolean,
): Promise<void> {
  try {
    const supabase = createAdminClient()
    const ip = await getClientIp()
    await supabase.from('login_attempts').insert({
      email: email.toLowerCase().trim(),
      ip_address: ip,
      success,
    })
  } catch (e) {
    console.error('[auth] Failed to record login attempt:', e)
  }
}
