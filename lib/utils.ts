import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDOP(amount: number): string {
  return new Intl.NumberFormat('es-DO', {
    style: 'currency',
    currency: 'DOP',
    minimumFractionDigits: 2,
  }).format(amount)
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('es-DO', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

export function whatsappLink(telefono: string, mensaje: string): string {
  const numero = telefono.replace(/\D/g, '')
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`
}

export function mensajeSaldoBajo(nombre: string, dias: number): string {
  return `Hola ${nombre}, tu saldo de streaming se agota en *${dias} día${dias !== 1 ? 's' : ''}*. Recarga para evitar el corte del servicio. ¡Gracias!`
}

export function calcularDiasRestantes(saldo: number, precioMensual: number): number | null {
  if (precioMensual <= 0) return null
  return Math.floor(saldo / (precioMensual / 30))
}

