'use client'

import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { Modal } from '@/components/ui/modal'
import { FormInput } from '@/components/ui/form-input'
import { PrimaryButton } from '@/components/ui/primary-button'
import { assignSlot } from '@/lib/actions/subscriptions'
import { addCliente } from '@/lib/actions/clients'
import { Cliente, CuentaMaestra } from '@/lib/types'

type Props = {
  cuenta: CuentaMaestra
  clientes: Cliente[]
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
        onClose={() => { setOpen(false); resetForm(); }}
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
              <select
                value={clienteId}
                onChange={e => setClienteId(e.target.value)}
                disabled={isPending}
                className="w-full px-3 py-2 bg-input-background border border-border rounded-lg text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-shadow"
              >
                <option value="">Seleccionar cliente...</option>
                {clientes.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.nombre_completo}
                  </option>
                ))}
              </select>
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
            <PrimaryButton type="button" variant="ghost" size="sm" onClick={() => { setOpen(false); resetForm(); }}>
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
