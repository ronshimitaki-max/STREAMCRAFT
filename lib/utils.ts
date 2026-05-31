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

/** Genera el mensaje de recordatorio para clientes con día de pago 30 */
export function mensajeRecordatorioDia30(
  nombreCliente: string,
  servicios: string[],
): string {
  const nombreServicio =
    servicios.length === 0
      ? 'Streaming'
      : servicios.length === 1
        ? servicios[0]
        : servicios.join(' y ')

  return `*¡Hola, ${nombreCliente}! 👋*

Te pasamos el recordatorio de renovación de tu servicio de *${nombreServicio}* correspondiente al *30 de este mes*.

Aprovecha el corte de fin de mes para asegurar tu pantalla y evitar suspensiones automáticas en el servicio utilizando nuestros métodos de pago (adjuntos en el flyer de abajo).

⚠️ *Nota importante:* Para evitar que el sistema suspenda tu perfil el día 30, recuerda procesar tu transferencia a tiempo. Las reactivaciones manuales de cuentas suspendidas pueden tardar debido al flujo de cierre de mes.

Al transferir, por favor *envía el capture del comprobante por esta vía* para asegurar la continuidad de tu servicio.

¡Feliz resto del día!`
}

/** Genera el mensaje de recordatorio para clientes con día de pago 15 */
export function mensajeRecordatorioDia15(
  nombreCliente: string,
  servicios: string[],
): string {
  const nombreServicio =
    servicios.length === 0
      ? 'Streaming'
      : servicios.length === 1
        ? servicios[0]
        : servicios.join(' y ')

  return `*¡Hola, ${nombreCliente}! 👋*

Te escribo de parte de *StreamCraft* para recordarte que la renovación de tu servicio de *${nombreServicio}* corresponde al próximo *15 de este mes*.

Para mantener tu pantalla activa sin interrupciones, puedes realizar tu transferencia desde hoy utilizando los métodos de pago habituales (adjuntos en el flyer de abajo).

⚠️ *Nota importante:* El sistema automatizado programa la suspensión de los accesos el mismo día 15 a las 6:00 PM si no se ha registrado el pago.

Una vez realices la transferencia, *responde a este mensaje enviando el comprobante* para que el sistema valide tu saldo de inmediato.

¡Muchas gracias por tu confianza!`
}

/** Genera el mensaje de recordatorio genérico para clientes con otro día de pago */
export function mensajeRecordatorioGenerico(
  nombreCliente: string,
  diaPago: number,
  servicios: string[],
): string {
  const nombreServicio =
    servicios.length === 0
      ? 'Streaming'
      : servicios.length === 1
        ? servicios[0]
        : servicios.join(' y ')

  return `*¡Hola, ${nombreCliente}! 👋*

Te escribo de parte de *StreamCraft* para recordarte que la renovación de tu servicio de *${nombreServicio}* corresponde al próximo *día ${diaPago} de este mes*.

Para mantener tu pantalla activa sin interrupciones, puedes realizar tu transferencia desde hoy utilizando los métodos de pago habituales (adjuntos en el flyer de abajo).

⚠️ *Nota importante:* El sistema automatizado programa la suspensión de los accesos el mismo día ${diaPago} si no se ha registrado el pago.

Una vez realices la transferencia, *responde a este mensaje enviando el comprobante* para que el sistema valide tu saldo de inmediato.

¡Muchas gracias por tu confianza!`
}
