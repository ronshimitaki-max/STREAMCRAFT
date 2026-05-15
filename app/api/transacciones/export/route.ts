import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { Transaccion, TipoMovimiento } from '@/lib/types'

const VALID_TIPOS: TipoMovimiento[] = [
  'Recarga',
  'Consumo_Servicio',
  'Ajuste_Penalidad',
]

// Tope de seguridad: máximo 10,000 filas en un export
const MAX_ROWS = 10_000

function csvEscape(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return ''
  const str = String(value)
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

export async function GET(request: NextRequest) {
  // Doble check de auth: el proxy ya redirigió, pero validamos explícitamente
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const searchParams = request.nextUrl.searchParams
  const q = (searchParams.get('q') ?? '').trim()
  const tipoParam = searchParams.get('tipo')
  const tipo: 'Todos' | TipoMovimiento = VALID_TIPOS.includes(tipoParam as TipoMovimiento)
    ? (tipoParam as TipoMovimiento)
    : 'Todos'

  let query = supabase
    .from('transacciones')
    .select(
      q
        ? '*, clientes!inner(nombre_completo, telefono_whatsapp)'
        : '*, clientes(nombre_completo, telefono_whatsapp)',
    )
    .order('fecha_movimiento', { ascending: false })
    .limit(MAX_ROWS)

  if (tipo !== 'Todos') query = query.eq('tipo_movimiento', tipo)
  if (q) query = query.ilike('clientes.nombre_completo', `%${q}%`)

  const { data, error } = await query

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const transacciones = (data ?? []) as (Transaccion & {
    clientes: { nombre_completo: string; telefono_whatsapp: string } | null
  })[]

  const header = [
    'Fecha',
    'Hora',
    'Cliente',
    'WhatsApp',
    'Tipo',
    'Monto (DOP)',
    'Referencia',
    'Notas',
  ]

  const rows = transacciones.map(t => {
    const fecha = new Date(t.fecha_movimiento)
    return [
      fecha.toLocaleDateString('es-DO', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }),
      fecha.toLocaleTimeString('es-DO', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }),
      t.clientes?.nombre_completo ?? '',
      t.clientes?.telefono_whatsapp ?? '',
      t.tipo_movimiento,
      Number(t.monto).toFixed(2),
      t.referencia_bancaria ?? '',
      t.notas ?? '',
    ]
  })

  const csvLines = [header, ...rows].map(row => row.map(csvEscape).join(','))
  const csv = '﻿' + csvLines.join('\r\n')

  const today = new Date().toISOString().split('T')[0]
  const filterTag = tipo !== 'Todos' ? `-${tipo.toLowerCase()}` : ''
  const queryTag = q ? `-${q.toLowerCase().replace(/[^a-z0-9]/g, '_').slice(0, 20)}` : ''
  const filename = `transacciones${filterTag}${queryTag}-${today}.csv`

  return new NextResponse(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  })
}
