import { describe, it, expect } from 'vitest'
import {
  phoneDOSchema,
  clienteSchema,
  addFundsSchema,
  cuentaSchema,
  assignSlotSchema,
} from '@/lib/validation/schemas'

describe('phoneDOSchema', () => {
  it('acepta teléfono RD de 10 dígitos y agrega prefijo 1', () => {
    const r = phoneDOSchema.safeParse('8091234567')
    expect(r.success).toBe(true)
    if (r.success) expect(r.data).toBe('18091234567')
  })

  it('acepta teléfono con código de país (11 dígitos)', () => {
    const r = phoneDOSchema.safeParse('18091234567')
    expect(r.success).toBe(true)
    if (r.success) expect(r.data).toBe('18091234567')
  })

  it('acepta formato con paréntesis y guiones', () => {
    const r = phoneDOSchema.safeParse('(809) 123-4567')
    expect(r.success).toBe(true)
    if (r.success) expect(r.data).toBe('18091234567')
  })

  it('acepta formato con puntos', () => {
    const r = phoneDOSchema.safeParse('809.123.4567')
    expect(r.success).toBe(true)
    if (r.success) expect(r.data).toBe('18091234567')
  })

  it('acepta código 829', () => {
    const r = phoneDOSchema.safeParse('8291234567')
    expect(r.success).toBe(true)
  })

  it('acepta código 849', () => {
    const r = phoneDOSchema.safeParse('8491234567')
    expect(r.success).toBe(true)
  })

  it('rechaza código de área no dominicano (787 Puerto Rico)', () => {
    const r = phoneDOSchema.safeParse('7871234567')
    expect(r.success).toBe(false)
  })

  it('rechaza teléfono muy corto', () => {
    const r = phoneDOSchema.safeParse('123')
    expect(r.success).toBe(false)
  })

  it('rechaza teléfono muy largo', () => {
    const r = phoneDOSchema.safeParse('1234567890123')
    expect(r.success).toBe(false)
  })

  it('rechaza string vacío', () => {
    const r = phoneDOSchema.safeParse('')
    expect(r.success).toBe(false)
  })

  it('rechaza solo letras', () => {
    const r = phoneDOSchema.safeParse('abcdefghij')
    expect(r.success).toBe(false)
  })
})

describe('clienteSchema', () => {
  it('acepta cliente válido', () => {
    const r = clienteSchema.safeParse({
      nombre_completo: 'Juan Pérez',
      telefono_whatsapp: '8091234567',
    })
    expect(r.success).toBe(true)
  })

  it('rechaza nombre muy corto', () => {
    const r = clienteSchema.safeParse({
      nombre_completo: 'JP',
      telefono_whatsapp: '8091234567',
    })
    expect(r.success).toBe(false)
  })

  it('rechaza teléfono inválido', () => {
    const r = clienteSchema.safeParse({
      nombre_completo: 'Juan Pérez',
      telefono_whatsapp: 'abc',
    })
    expect(r.success).toBe(false)
  })

  it('hace trim del nombre', () => {
    const r = clienteSchema.safeParse({
      nombre_completo: '  Juan  ',
      telefono_whatsapp: '8091234567',
    })
    expect(r.success).toBe(true)
    if (r.success) expect(r.data.nombre_completo).toBe('Juan')
  })
})

describe('addFundsSchema', () => {
  const uuid = '123e4567-e89b-12d3-a456-426614174000'

  it('acepta recarga válida', () => {
    const r = addFundsSchema.safeParse({
      cliente_id: uuid,
      monto: 1500,
    })
    expect(r.success).toBe(true)
  })

  it('rechaza monto cero', () => {
    const r = addFundsSchema.safeParse({ cliente_id: uuid, monto: 0 })
    expect(r.success).toBe(false)
  })

  it('rechaza monto negativo', () => {
    const r = addFundsSchema.safeParse({ cliente_id: uuid, monto: -100 })
    expect(r.success).toBe(false)
  })

  it('rechaza monto excesivo', () => {
    const r = addFundsSchema.safeParse({ cliente_id: uuid, monto: 99_999_999 })
    expect(r.success).toBe(false)
  })

  it('rechaza UUID inválido', () => {
    const r = addFundsSchema.safeParse({ cliente_id: 'not-uuid', monto: 100 })
    expect(r.success).toBe(false)
  })
})

describe('cuentaSchema', () => {
  const base = {
    proveedor: 'Netflix',
    correo_acceso: 'test@example.com',
    password_acceso: 'pwd1234',
    capacidad_total: 4,
    costo_operativo_mensual: 900,
    fecha_proxima_renovacion: '2026-12-01',
  }

  it('acepta cuenta válida', () => {
    expect(cuentaSchema.safeParse(base).success).toBe(true)
  })

  it('rechaza correo inválido', () => {
    const r = cuentaSchema.safeParse({ ...base, correo_acceso: 'noemail' })
    expect(r.success).toBe(false)
  })

  it('rechaza password corto', () => {
    const r = cuentaSchema.safeParse({ ...base, password_acceso: 'ab' })
    expect(r.success).toBe(false)
  })

  it('rechaza capacidad 0', () => {
    const r = cuentaSchema.safeParse({ ...base, capacidad_total: 0 })
    expect(r.success).toBe(false)
  })

  it('rechaza capacidad mayor a 10', () => {
    const r = cuentaSchema.safeParse({ ...base, capacidad_total: 50 })
    expect(r.success).toBe(false)
  })

  it('rechaza costo negativo', () => {
    const r = cuentaSchema.safeParse({ ...base, costo_operativo_mensual: -100 })
    expect(r.success).toBe(false)
  })

  it('rechaza fecha mal formada', () => {
    const r = cuentaSchema.safeParse({ ...base, fecha_proxima_renovacion: '13/05/2026' })
    expect(r.success).toBe(false)
  })
})

describe('assignSlotSchema', () => {
  const uuid = '123e4567-e89b-12d3-a456-426614174000'
  const base = {
    cliente_id: uuid,
    cuenta_id: uuid,
    nombre_perfil: 'Juan',
    precio_pactado_mensual: 500,
  }

  it('acepta slot sin PIN', () => {
    expect(assignSlotSchema.safeParse(base).success).toBe(true)
  })

  it('acepta PIN de 4 dígitos', () => {
    const r = assignSlotSchema.safeParse({ ...base, pin_perfil: '1234' })
    expect(r.success).toBe(true)
  })

  it('acepta PIN de 6 dígitos', () => {
    const r = assignSlotSchema.safeParse({ ...base, pin_perfil: '123456' })
    expect(r.success).toBe(true)
  })

  it('rechaza PIN con letras', () => {
    const r = assignSlotSchema.safeParse({ ...base, pin_perfil: 'abcd' })
    expect(r.success).toBe(false)
  })

  it('rechaza PIN muy corto', () => {
    const r = assignSlotSchema.safeParse({ ...base, pin_perfil: '12' })
    expect(r.success).toBe(false)
  })

  it('rechaza precio cero', () => {
    const r = assignSlotSchema.safeParse({ ...base, precio_pactado_mensual: 0 })
    expect(r.success).toBe(false)
  })

  it('rechaza nombre de perfil vacío', () => {
    const r = assignSlotSchema.safeParse({ ...base, nombre_perfil: '' })
    expect(r.success).toBe(false)
  })
})
