import { createClient } from '@supabase/supabase-js'

function decodeJwtRole(token: string): string | null {
  try {
    const [, payload] = token.split('.')
    const decoded = JSON.parse(
      Buffer.from(payload, 'base64').toString('utf-8'),
    )
    return decoded.role ?? null
  } catch {
    return null
  }
}

export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!url) {
    throw new Error('NEXT_PUBLIC_SUPABASE_URL no está configurado en .env.local')
  }
  if (!serviceKey) {
    throw new Error(
      'SUPABASE_SERVICE_ROLE_KEY no está configurado en .env.local — sin esto las Server Actions no pueden escribir en la base de datos',
    )
  }

  const role = decodeJwtRole(serviceKey)
  if (role !== 'service_role') {
    throw new Error(
      `[admin client] SUPABASE_SERVICE_ROLE_KEY tiene role="${role}" (debería ser "service_role"). Probablemente copiaste la anon key por error. Ve a Supabase → Project Settings → API → "service_role" secret.`,
    )
  }

  return createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
    global: {
      headers: {
        Authorization: `Bearer ${serviceKey}`,
      },
    },
  })
}
