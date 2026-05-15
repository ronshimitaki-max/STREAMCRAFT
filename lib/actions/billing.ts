'use server'

import { revalidatePath } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/admin'
import { logAdminAction } from '@/lib/audit'
import { requireRole } from '@/lib/auth/permissions'

export async function executeManualBilling() {
  try {
    await requireRole('admin')
  } catch (e) {
    return {
      error: e instanceof Error ? e.message : 'No autorizado',
      cobrados: 0,
      suspendidos: 0,
    }
  }

  const supabase = createAdminClient()
  const today = new Date().toISOString().split('T')[0]

  const { data: suscripciones, error } = await supabase
    .from('suscripciones_activas')
    .select('id')
    .eq('estado_suscripcion', 'Activa')
    .lte('fecha_proximo_cobro', today)

  if (error) return { error: error.message, cobrados: 0, suspendidos: 0 }

  let cobrados = 0
  let suspendidos = 0
  let errores = 0

  for (const sub of suscripciones ?? []) {
    const { data, error: fnError } = await supabase.rpc('cobrar_suscripcion', {
      p_suscripcion_id: sub.id,
    })

    if (fnError) {
      errores++
    } else if (data === 'COBRADO') {
      cobrados++
    } else if (data === 'SUSPENDIDO') {
      suspendidos++
    }
  }

  const total = suscripciones?.length ?? 0
  if (total > 0) {
    await logAdminAction({
      action: 'cobro_manual_ejecutado',
      description: `Ejecutó ciclo de cobro: ${cobrados} cobradas, ${suspendidos} suspendidas${errores ? `, ${errores} errores` : ''}`,
      metadata: { cobrados, suspendidos, errores, total },
    })
  }

  revalidatePath('/')
  revalidatePath('/clientes')
  revalidatePath('/transacciones')
  revalidatePath('/inventario')

  return { error: null, cobrados, suspendidos, errores, total }
}
