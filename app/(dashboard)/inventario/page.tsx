import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { AddCuentaDialog } from '@/components/inventario/add-cuenta-dialog'
import { InventoryStats } from '@/components/inventario/inventory-stats'
import { InventoryGrid } from '@/components/inventario/inventory-grid'
import { RenewalCalendar } from '@/components/inventario/renewal-calendar'
import { CuentaMaestra, Cliente, SuscripcionActiva } from '@/lib/types'

export const revalidate = 0

export default async function InventarioPage() {
  const supabase = await createClient()
  const adminSupabase = createAdminClient()

  const [{ data: cuentas }, { data: clientes }, { data: suscripciones }] =
    await Promise.all([
      supabase.from('cuentas_maestras').select('*').order('proveedor'),
      // Traer clientes con sus suscripciones activas para el combobox
      adminSupabase
        .from('clientes')
        .select(`
          *,
          suscripciones_activas(
            estado_suscripcion,
            cuentas_maestras(proveedor)
          )
        `)
        .order('nombre_completo')
        .limit(1000),
      supabase.from('suscripciones_activas').select('*, clientes(*)'),
    ])

  const cuentasData = (cuentas ?? []) as CuentaMaestra[]
  const totalSlots = cuentasData.reduce((s, c) => s + c.capacidad_total, 0)
  const usedSlots = cuentasData.reduce((s, c) => s + c.slots_ocupados, 0)
  const freeSlots = totalSlots - usedSlots

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto pb-12">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-foreground">Inventario de Cuentas</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {freeSlots} slot{freeSlots !== 1 ? 's' : ''} libre{freeSlots !== 1 ? 's' : ''} de{' '}
            {totalSlots} totales
          </p>
        </div>
        <AddCuentaDialog />
      </div>

      <InventoryStats totalSlots={totalSlots} usedSlots={usedSlots} freeSlots={freeSlots} />

      <RenewalCalendar cuentas={cuentasData} />

      <InventoryGrid
        cuentas={cuentasData}
        clientes={(clientes ?? []) as Cliente[]}
        suscripciones={
          (suscripciones ?? []) as (SuscripcionActiva & { clientes: Cliente })[]
        }
      />
    </div>
  )
}

