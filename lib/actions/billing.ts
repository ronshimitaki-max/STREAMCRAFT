'use server'

import { revalidatePath } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/admin'

export async function executeManualBilling() {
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

  revalidatePath('/')
  revalidatePath('/clientes')
  revalidatePath('/transacciones')
  revalidatePath('/inventario')

  return {
    error: null,
    cobrados,
    suspendidos,
    errores,
    total: suscripciones?.length ?? 0,
  }
}
