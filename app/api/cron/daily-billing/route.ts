import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createAdminClient()
  const today = new Date().toISOString().split('T')[0]

  const { data: suscripciones, error } = await supabase
    .from('suscripciones_activas')
    .select('id')
    .eq('estado_suscripcion', 'Activa')
    .lte('fecha_proximo_cobro', today)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const results = { cobrados: 0, suspendidos: 0, errores: 0 }

  for (const sub of suscripciones ?? []) {
    const { data, error: fnError } = await supabase.rpc('cobrar_suscripcion', {
      p_suscripcion_id: sub.id,
    })

    if (fnError) {
      results.errores++
    } else if (data === 'COBRADO') {
      results.cobrados++
    } else if (data === 'SUSPENDIDO') {
      results.suspendidos++
    }
  }

  return NextResponse.json({ ok: true, fecha: today, ...results })
}
