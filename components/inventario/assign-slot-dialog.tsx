'use client'

import { useState, useTransition, useRef, useEffect } from 'react'
import { toast } from 'sonner'
import { Search, X, User, ChevronDown } from 'lucide-react'
import { Modal } from '@/components/ui/modal'
import { FormInput } from '@/components/ui/form-input'
import { PrimaryButton } from '@/components/ui/primary-button'
import { assignSlot } from '@/lib/actions/subscriptions'
import { addCliente } from '@/lib/actions/clients'
import { Cliente, CuentaMaestra, SuscripcionActiva } from '@/lib/types'

type ClienteConSubs = Cliente & {
  suscripciones_activas?: (Pick<SuscripcionActiva, 'estado_suscripcion'> & {
    cuentas_maestras?: { proveedor: string } | null
  })[]
}

type Props = {
  cuenta: CuentaMaestra
  clientes: ClienteConSubs[]
}

/** Combobox con búsqueda para seleccionar cliente */
function ClienteCombobox({
  clientes,
  value,
  onChange,
  disabled,
}: {
  clientes: ClienteConSubs[]
  value: string
  onChange: (id: string) => void
  disabled?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const selected = clientes.find(c => c.id === value)

  const filtered = clientes.filter(
    c =>
      c.nombre_completo.toLowerCase().includes(query.toLowerCase()) ||
      c.telefono_whatsapp.includes(query),
  )

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  function handleSelect(id: string) {
    onChange(id)
    setOpen(false)
    setQuery('')
  }

  function handleClear(e: React.MouseEvent) {
    e.stopPropagation()
    onChange('')
    setQuery('')
  }

  return (
    <div ref={containerRef} className="relative">
      {/* Trigger */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          setOpen(v => !v)
          setTimeout(() => inputRef.current?.focus(), 50)
        }}
        className="w-full flex items-center justify-between gap-2 px-3 py-2.5 bg-input-background border border-border rounded-lg text-sm text-left focus:outline-none focus:ring-2 focus:ring-primary/40 transition-shadow hover:border-primary/40 disabled:opacity-50 cursor-pointer"
      >
        {selected ? (
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
              <User className="w-3 h-3 text-primary" />
            </div>
            <span className="font-medium text-foreground truncate">{selected.nombre_completo}</span>
          </div>
        ) : (
          <span className="text-muted-foreground">Seleccionar cliente...</span>
        )}
        <div className="flex items-center gap-1 shrink-0">
          {selected && (
            <span
              role="button"
              tabIndex={0}
              onClick={handleClear}
              onKeyDown={e => e.key === 'Enter' && handleClear(e as unknown as React.MouseEvent)}
              className="p-0.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </span>
          )}
          <ChevronDown
            className={`w-4 h-4 text-muted-foreground transition-transform ${open ? 'rotate-180' : ''}`}
          />
        </div>
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute z-50 mt-1 w-full bg-card border border-border rounded-xl shadow-xl overflow-hidden">
          {/* Search input */}
          <div className="p-2 border-b border-border">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
              <input
                ref={inputRef}
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Buscar por nombre o teléfono..."
                className="w-full pl-8 pr-3 py-1.5 bg-background border border-border rounded-lg text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-shadow"
              />
            </div>
          </div>

          {/* List */}
          <div className="max-h-56 overflow-y-auto divide-y divide-border">
            {filtered.length === 0 ? (
              <div className="px-4 py-5 text-center text-sm text-muted-foreground">
                No se encontraron clientes
              </div>
            ) : (
              filtered.map(c => {
                const servicios = (c.suscripciones_activas ?? [])
                  .filter(s => s.estado_suscripcion === 'Activa' && s.cuentas_maestras?.proveedor)
                  .map(s => s.cuentas_maestras!.proveedor)
                const isSelected = c.id === value

                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleSelect(c.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-primary/10'
                        : 'hover:bg-muted/50'
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                        isSelected ? 'bg-primary/20' : 'bg-muted'
                      }`}
                    >
                      <User className={`w-3.5 h-3.5 ${isSelected ? 'text-primary' : 'text-muted-foreground'}`} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-semibold truncate ${
                          isSelected ? 'text-primary' : 'text-foreground'
                        }`}
                      >
                        {c.nombre_completo}
                      </p>
                      <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                        <span className="text-[10px] text-muted-foreground">{c.telefono_whatsapp}</span>
                        {servicios.map(s => (
                          <span
                            key={s}
                            className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-primary/10 text-primary"
                          >
                            {s}
                          </span>
                        ))}
                        {servicios.length === 0 && (
                          <span className="text-[10px] text-muted-foreground/60 italic">Sin servicios</span>
                        )}
                      </div>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export function AssignSlotDialog({ cuenta, clientes }: Props) {
  const [open, setOpen] = useState(false)
  const [clienteId, setClienteId] = useState('')
  const [isNewClient, setIsNewClient] = useState(false)
  const [newClientNombre, setNewClientNombre] = useState('')
  const [newClientTelefono, setNewClientTelefono] = useState('')
  const [newClientDiaPago, setNewClientDiaPago] = useState('')
  const [error, setError] = useState('')
  const [isPending, startTransition] = useTransition()

  const slotsLibres = cuenta.capacidad_total - cuenta.slots_ocupados
  const disabled = slotsLibres === 0

  const defaultFechaCobro = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
    .toISOString()
    .split('T')[0]

  function resetForm() {
    setClienteId('')
    setNewClientNombre('')
    setNewClientTelefono('')
    setNewClientDiaPago('')
    setIsNewClient(false)
    setError('')
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')

    if (!isNewClient && !clienteId) {
      setError('Selecciona un cliente')
      return
    }

    const form = e.currentTarget
    const data = Object.fromEntries(new FormData(form))
    const precio = parseFloat(data.precio as string)

    if (isNaN(precio) || precio <= 0) {
      setError('Precio inválido')
      return
    }

    startTransition(async () => {
      let activeClienteId = clienteId

      if (isNewClient) {
        if (!newClientNombre.trim() || !newClientTelefono.trim()) {
          setError('Nombre y WhatsApp son requeridos')
          return
        }
        const cResult = await addCliente({
          nombre_completo: newClientNombre.trim(),
          telefono_whatsapp: newClientTelefono.trim(),
          dia_pago: newClientDiaPago ? parseInt(newClientDiaPago) : null,
        })
        if (cResult.error) {
          setError(cResult.error)
          toast.error('No se pudo crear el cliente', { description: cResult.error })
          return
        }
        activeClienteId = cResult.id!
      }

      const result = await assignSlot({
        cliente_id: activeClienteId,
        cuenta_id: cuenta.id,
        nombre_perfil: data.nombre_perfil as string,
        pin_perfil: (data.pin_perfil as string) || undefined,
        precio_pactado_mensual: precio,
        fecha_proximo_cobro: (data.fecha_proximo_cobro as string) || undefined,
      })

      if (result.error) {
        setError(result.error)
        toast.error('No se pudo asignar', { description: result.error })
      } else {
        toast.success(isNewClient ? 'Cliente creado y slot asignado' : 'Slot asignado')
        setOpen(false)
        resetForm()
        form.reset()
      }
    })
  }

  return (
    <>
      <PrimaryButton
        variant="secondary"
        size="sm"
        onClick={() => setOpen(true)}
        disabled={disabled}
      >
        Asignar Slot
      </PrimaryButton>

      <Modal
        open={open}
        onClose={() => { setOpen(false); resetForm() }}
        title={`Asignar Slot — ${cuenta.proveedor}`}
        description={`${slotsLibres} slot${slotsLibres !== 1 ? 's' : ''} disponible${slotsLibres !== 1 ? 's' : ''}`}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {isNewClient ? (
            <div className="space-y-3 border border-primary/20 bg-primary/5 p-3 rounded-lg relative">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-primary uppercase tracking-wider">Nuevo Cliente</span>
                <button
                  type="button"
                  onClick={() => setIsNewClient(false)}
                  className="text-xs font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  Seleccionar existente
                </button>
              </div>
              <div className="space-y-3">
                <FormInput
                  label="Nombre completo"
                  value={newClientNombre}
                  onChange={e => setNewClientNombre(e.target.value)}
                  placeholder="Ej. Juan Pérez"
                  required={isNewClient}
                  disabled={isPending}
                />
                <FormInput
                  label="WhatsApp (con código de país)"
                  value={newClientTelefono}
                  onChange={e => setNewClientTelefono(e.target.value)}
                  placeholder="Ej. 18091234567"
                  required={isNewClient}
                  disabled={isPending}
                />
                <FormInput
                  label="Día de pago mensual (1 - 31)"
                  value={newClientDiaPago}
                  onChange={e => setNewClientDiaPago(e.target.value)}
                  placeholder="Ej. 15 o 30"
                  type="number"
                  min="1"
                  max="31"
                  disabled={isPending}
                />
              </div>
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="text-sm font-medium text-foreground block">Cliente</label>
                <button
                  type="button"
                  onClick={() => setIsNewClient(true)}
                  className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                >
                  + Nuevo cliente
                </button>
              </div>
              <ClienteCombobox
                clientes={clientes}
                value={clienteId}
                onChange={setClienteId}
                disabled={isPending}
              />
              {clienteId && (() => {
                const c = clientes.find(x => x.id === clienteId)
                const servicios = (c?.suscripciones_activas ?? [])
                  .filter(s => s.estado_suscripcion === 'Activa' && s.cuentas_maestras?.proveedor)
                  .map(s => s.cuentas_maestras!.proveedor)
                if (servicios.length === 0) return null
                return (
                  <p className="text-xs text-muted-foreground flex items-center gap-1 flex-wrap">
                    <span>Ya tiene:</span>
                    {servicios.map(s => (
                      <span key={s} className="font-semibold text-primary">{s}</span>
                    ))}
                    <span className="text-emerald-500 font-semibold">— se puede agregar otro servicio ✓</span>
                  </p>
                )
              })()}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <FormInput
              label="Nombre del perfil"
              name="nombre_perfil"
              required
              disabled={isPending}
            />
            <FormInput
              label="PIN (opcional)"
              name="pin_perfil"
              maxLength={6}
              disabled={isPending}
            />
          </div>
          <FormInput
            label="Precio mensual (DOP)"
            name="precio"
            type="number"
            min="1"
            step="0.01"
            required
            disabled={isPending}
          />
          <FormInput
            label="Fecha del próximo cobro / Día de pago"
            name="fecha_proximo_cobro"
            type="date"
            defaultValue={defaultFechaCobro}
            required
            disabled={isPending}
          />
          <p className="text-xs text-muted-foreground -mt-2">
            Determina cuándo se realizará el cobro automático de este servicio. Por defecto se calcula como hoy + 30 días.
          </p>
          {error && <p className="text-xs text-destructive">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <PrimaryButton type="button" variant="ghost" size="sm" onClick={() => { setOpen(false); resetForm() }}>
              Cancelar
            </PrimaryButton>
            <PrimaryButton type="submit" size="sm" disabled={isPending}>
              {isPending ? 'Asignando...' : 'Asignar'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>
    </>
  )
}
