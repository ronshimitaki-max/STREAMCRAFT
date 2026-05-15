import { describe, it, expect } from 'vitest'
import {
  formatDOP,
  formatDate,
  whatsappLink,
  mensajeSaldoBajo,
  calcularDiasRestantes,
} from '@/lib/utils'

describe('formatDOP', () => {
  it('formatea con símbolo de pesos dominicanos', () => {
    expect(formatDOP(1500)).toMatch(/RD/)
    expect(formatDOP(1500)).toContain('1,500')
  })

  it('incluye dos decimales', () => {
    expect(formatDOP(1500.5)).toContain('.50')
  })

  it('maneja cero', () => {
    expect(formatDOP(0)).toContain('0.00')
  })
})

describe('formatDate', () => {
  it('formatea fecha en es-DO con dos dígitos', () => {
    const out = formatDate('2026-05-13')
    expect(out).toMatch(/\d{2}\/\d{2}\/\d{4}/)
  })
})

describe('whatsappLink', () => {
  it('genera URL wa.me con número normalizado', () => {
    const url = whatsappLink('18091234567', 'hola')
    expect(url).toBe('https://wa.me/18091234567?text=hola')
  })

  it('quita caracteres no numéricos del teléfono', () => {
    const url = whatsappLink('(809) 123-4567', 'hola')
    expect(url).toContain('8091234567')
    expect(url).not.toContain('(')
  })

  it('encoda el mensaje correctamente', () => {
    const url = whatsappLink('18091234567', 'hola ¿qué tal?')
    expect(url).toContain('%C2%BFqu%C3%A9')
  })
})

describe('mensajeSaldoBajo', () => {
  it('pluraliza días correctamente', () => {
    expect(mensajeSaldoBajo('Juan', 3)).toContain('3 días')
    expect(mensajeSaldoBajo('Juan', 1)).toContain('1 día')
    expect(mensajeSaldoBajo('Juan', 1)).not.toContain('1 días')
  })

  it('incluye el nombre del cliente', () => {
    expect(mensajeSaldoBajo('María', 5)).toContain('María')
  })
})

describe('calcularDiasRestantes', () => {
  it('saldo igual a precio mensual = 30 días', () => {
    expect(calcularDiasRestantes(900, 900)).toBe(30)
  })

  it('saldo es la mitad = 15 días', () => {
    expect(calcularDiasRestantes(450, 900)).toBe(15)
  })

  it('redondea hacia abajo (floor)', () => {
    // 900 / 30 = 30/día. 450 / 30 = 15. 449 / 30 = 14.96 → 14
    expect(calcularDiasRestantes(449, 900)).toBe(14)
  })

  it('precio cero retorna null', () => {
    expect(calcularDiasRestantes(1000, 0)).toBe(null)
  })

  it('precio negativo retorna null', () => {
    expect(calcularDiasRestantes(1000, -100)).toBe(null)
  })

  it('saldo cero retorna 0 días', () => {
    expect(calcularDiasRestantes(0, 900)).toBe(0)
  })
})
