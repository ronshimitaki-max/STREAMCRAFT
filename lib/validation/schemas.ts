import { z } from 'zod'

/**
 * Teléfono dominicano normalizado.
 * Acepta entradas con guiones, paréntesis, espacios, puntos.
 * Convierte siempre a formato canónico: 1809XXXXXXX (11 dígitos).
 * Códigos de área válidos en RD: 809, 829, 849.
 */
export const phoneDOSchema = z
  .string()
  .trim()
  .min(1, 'El teléfono es requerido')
  .transform(val => val.replace(/\D/g, ''))
  .refine(
    val => val.length === 10 || (val.length === 11 && val.startsWith('1')),
    'Debe tener 10 u 11 dígitos (con o sin el 1 de país)',
  )
  .transform(val => (val.length === 10 ? '1' + val : val))
  .refine(
    val => ['809', '829', '849'].includes(val.slice(1, 4)),
    'Código de área debe ser 809, 829 o 849',
  )

export const clienteSchema = z.object({
  nombre_completo: z
    .string()
    .trim()
    .min(3, 'El nombre debe tener al menos 3 caracteres')
    .max(80, 'El nombre es demasiado largo'),
  telefono_whatsapp: phoneDOSchema,
  dia_pago: z
    .preprocess(
      val => (val === '' || val === undefined || val === null ? undefined : Number(val)),
      z.number().int().min(1, 'El día debe ser entre 1 y 31').max(31, 'El día debe ser entre 1 y 31').optional()
    )
    .nullable()
    .optional(),
})

export const clienteUpdateSchema = z.object({
  nombre_completo: z
    .string()
    .trim()
    .min(3, 'El nombre debe tener al menos 3 caracteres')
    .max(80, 'El nombre es demasiado largo')
    .optional(),
  telefono_whatsapp: phoneDOSchema.optional(),
  estado: z.enum(['Activo', 'Moroso', 'Inactivo']).optional(),
  dia_pago: z
    .preprocess(
      val => (val === '' || val === undefined || val === null ? undefined : Number(val)),
      z.number().int().min(1, 'El día debe ser entre 1 y 31').max(31, 'El día debe ser entre 1 y 31').optional()
    )
    .nullable()
    .optional(),
})

export const addFundsSchema = z.object({
  cliente_id: z.string().uuid('ID de cliente inválido'),
  monto: z
    .number({ message: 'El monto debe ser un número' })
    .positive('El monto debe ser mayor a 0')
    .max(1_000_000, 'El monto parece excesivo (máximo 1,000,000)'),
  referencia_bancaria: z
    .string()
    .trim()
    .max(120, 'Referencia muy larga')
    .optional()
    .or(z.literal('')),
  notas: z.string().trim().max(500, 'Notas muy largas').optional().or(z.literal('')),
})

export const crearRecargaPendienteSchema = addFundsSchema
export const rechazarRecargaSchema = z.object({
  id: z.string().uuid(),
  motivo: z
    .string()
    .trim()
    .max(300, 'Motivo muy largo')
    .optional()
    .or(z.literal('')),
})

export const addAdminSchema = z.object({
  email: z.email('Correo inválido'),
  nombre: z.string().trim().min(2, 'Nombre muy corto').max(80, 'Nombre muy largo'),
  password: z.string().min(8, 'Contraseña debe tener al menos 8 caracteres'),
  role: z.enum(['admin', 'operator']),
})

export const cuentaSchema = z.object({
  proveedor: z
    .string()
    .trim()
    .min(2, 'Proveedor debe tener al menos 2 caracteres')
    .max(50, 'Nombre de proveedor muy largo'),
  correo_acceso: z.email('Formato de correo inválido'),
  password_acceso: z.string().min(4, 'La contraseña debe tener al menos 4 caracteres'),
  capacidad_total: z
    .number()
    .int('Debe ser un número entero')
    .min(1, 'Mínimo 1 pantalla')
    .max(10, 'Máximo 10 pantallas'),
  costo_operativo_mensual: z
    .number()
    .nonnegative('No puede ser negativo')
    .max(100_000, 'Costo parece excesivo'),
  fecha_proxima_renovacion: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato de fecha inválido (YYYY-MM-DD)'),
})

export const cuentaUpdateSchema = cuentaSchema.partial()

export const assignSlotSchema = z.object({
  cliente_id: z.string().uuid('Selecciona un cliente válido'),
  cuenta_id: z.string().uuid('Cuenta inválida'),
  nombre_perfil: z
    .string()
    .trim()
    .min(1, 'El nombre del perfil es requerido')
    .max(30, 'Nombre de perfil muy largo'),
  pin_perfil: z
    .string()
    .regex(/^\d{4,6}$/, 'PIN debe ser 4 a 6 dígitos')
    .optional()
    .or(z.literal('')),
  precio_pactado_mensual: z
    .number()
    .positive('El precio debe ser mayor a 0')
    .max(50_000, 'Precio parece excesivo'),
  fecha_proximo_cobro: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato de fecha inválido (YYYY-MM-DD)')
    .optional()
    .or(z.literal('')),
})

/**
 * Helper que extrae el primer mensaje de error de un ZodError.
 * Útil para los Server Actions que devuelven `{ error: string }`.
 */
export function firstError(result: {
  success: boolean
  error?: z.ZodError
}): string | null {
  if (result.success || !result.error) return null
  return result.error.issues[0]?.message ?? 'Datos inválidos'
}
