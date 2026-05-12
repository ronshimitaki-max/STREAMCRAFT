# StreamCraft — Work Log Completo

> Bitácora de todo el trabajo realizado en el proyecto **StreamCraft** desde la creación inicial hasta la integración del diseño de Figma. Lectura de arriba a abajo en orden cronológico.

---

## 🎯 Contexto del proyecto

**StreamCraft** es un sistema admin-only para gestionar la reventa de servicios de streaming (Netflix, Disney+, Max, etc.). El administrador gestiona:

- **Inventario** de cuentas maestras con capacidad de slots (pantallas).
- **Clientes** con saldo prepagado en pesos dominicanos (DOP).
- **Ciclo de cobro diario** automatizado vía cron.
- **Libro mayor inmutable** de todas las transacciones.

El sistema reemplaza un flujo manual basado en Excel + WhatsApp.

---

## 📦 Stack final

| Capa | Tecnología |
|---|---|
| Framework | Next.js 16.2.5 (App Router + Turbopack) |
| Lenguaje | TypeScript (strict) |
| Estilo | Tailwind CSS v4 con CSS variables |
| Base de datos / Auth | Supabase (PostgreSQL + Auth) |
| Animaciones | `motion` (Motion v12) |
| Iconos | `lucide-react` |
| Toasts | `sonner` |
| Tema | `next-themes` (light + dark + system) |
| Fuente | Plus Jakarta Sans (next/font/google) |
| Validación env | Validación manual en `lib/supabase/admin.ts` |
| Deploy destino | Vercel (con Cron Jobs nativos) |

---

# PARTE 1 — Construcción inicial (sesión 1)

## 1.1 Análisis del brief

El usuario entregó 4 documentos de diseño:

- `01_Business_Context.md` — Problemas a resolver, reglas de negocio.
- `02_Architecture_and_Data_Model.md` — Stack y modelo relacional (4 tablas).
- `03_Logic_and_Endpoints.md` — Motor de cobro diario y endpoints.
- `04_Data_and_Deliverables.md` — UI action-driven con 3 zonas (roja/amarilla/verde).

## 1.2 Setup del proyecto

```bash
npx create-next-app@latest listostream --typescript --tailwind --app --no-src-dir
```

> El proyecto se scaffolded en una carpeta `listostream/` temporal (porque npm no acepta mayúsculas en el nombre del paquete) y luego se movió a `STREAMCRAFT/`.

**Dependencias agregadas:**
```bash
npm install @supabase/ssr @supabase/supabase-js date-fns zod
npx shadcn@latest init --defaults
npx shadcn@latest add badge card dialog dropdown-menu input label select separator table tabs textarea sonner
```

⚠️ **Sorpresa:** `shadcn init` por defecto eligió `@base-ui/react` en lugar de Radix. Esto cambió la API de los componentes — usan `render` prop en lugar de `asChild`.

## 1.3 Arquitectura inicial de archivos

```
STREAMCRAFT/
├── app/
│   ├── (auth)/login/page.tsx
│   ├── (dashboard)/
│   │   ├── layout.tsx
│   │   ├── page.tsx (Dashboard)
│   │   ├── clientes/page.tsx
│   │   ├── inventario/page.tsx
│   │   └── transacciones/page.tsx
│   └── api/cron/daily-billing/route.ts
├── components/
│   ├── ui/ (shadcn components)
│   ├── dashboard/ (red-zone, yellow-zone, green-zone)
│   ├── clientes/ (cliente-table, add-funds-dialog, add-cliente-dialog)
│   ├── inventario/ (cuenta-card, add-cuenta-dialog, assign-slot-dialog)
│   └── transacciones/ (transaction-table)
├── lib/
│   ├── supabase/ (client.ts, server.ts, admin.ts)
│   ├── actions/ (clients.ts, subscriptions.ts, cuentas.ts, billing.ts)
│   ├── types.ts
│   └── utils.ts
├── middleware.ts → renombrado a proxy.ts
└── supabase/migrations/ (001_schema.sql, 002_rls.sql, 003_functions.sql)
```

## 1.4 Modelo de datos (Supabase)

**4 tablas + 3 ENUMs:**

```sql
-- ENUMs
CREATE TYPE estado_cliente AS ENUM ('Activo', 'Moroso', 'Inactivo');
CREATE TYPE estado_suscripcion AS ENUM ('Activa', 'Suspendida');
CREATE TYPE tipo_movimiento AS ENUM ('Recarga', 'Consumo_Servicio', 'Ajuste_Penalidad');

-- Tablas
clientes (id, nombre_completo, telefono_whatsapp, saldo_actual, estado, created_at)
cuentas_maestras (id, proveedor, correo_acceso, password_acceso, capacidad_total,
                  slots_ocupados, costo_operativo_mensual, fecha_proxima_renovacion, created_at)
suscripciones_activas (id, cliente_id, cuenta_id, nombre_perfil, pin_perfil,
                       precio_pactado_mensual, fecha_proximo_cobro, estado_suscripcion,
                       corte_manual_at, created_at)
transacciones (id, cliente_id, tipo_movimiento, monto, suscripcion_relacionada,
               referencia_bancaria, notas, fecha_movimiento)
```

**Funciones y triggers:**

- `cobrar_suscripcion(suscripcion_id UUID)` → Función PL/pgSQL atómica que:
  - Bloquea fila con `FOR UPDATE`
  - Si saldo suficiente: descuenta, inserta transacción, avanza fecha 30 días.
  - Si insuficiente: marca suscripción como `Suspendida` y cliente como `Moroso`.
- Trigger `sync_slots_ocupados` mantiene `cuentas_maestras.slots_ocupados` sincronizado automáticamente.

## 1.5 Auth & Seguridad

**Supabase Auth + RLS:**

- Login admin-only con Email/Password.
- `middleware.ts` (luego `proxy.ts` en Next.js 16) redirige a `/login` si no hay sesión.
- RLS habilitado en las 4 tablas con política `auth.uid() IS NOT NULL`.
- Tabla `transacciones` con políticas separadas para SELECT e INSERT (sin UPDATE/DELETE → libro mayor inmutable).

## 1.6 Motor de cobro diario (cron)

**Endpoint:** `POST /api/cron/daily-billing` protegido con `CRON_SECRET`.

**Flujo:**
1. Bearer auth check con `CRON_SECRET`.
2. Query: `suscripciones_activas` con `fecha_proximo_cobro <= today` y estado `Activa`.
3. Por cada suscripción: llama a `cobrar_suscripcion()` SQL.
4. Retorna conteo: `{ cobrados, suspendidos, errores }`.

**Configurado en `vercel.json`:**
```json
{ "crons": [{ "path": "/api/cron/daily-billing", "schedule": "0 7 * * *" }] }
```
(7am UTC = 3am AST)

## 1.7 Server Actions

Para mutaciones desde el cliente:

- `lib/actions/clients.ts` — `addCliente`, `addFunds`, `updateClienteEstado`
- `lib/actions/subscriptions.ts` — `assignSlot`, `cancelSubscription`, `confirmManualCut`, `reactivateSubscription`
- `lib/actions/cuentas.ts` — `addCuenta`, `updateCuenta`, `deleteCuenta`
- `lib/actions/billing.ts` — `executeManualBilling` (mismo flujo del cron, pero desde el dashboard)

## 1.8 Migraciones SQL ejecutadas en Supabase

El usuario ejecutó manualmente las 3 migraciones en `Supabase → SQL Editor`:
1. `001_schema.sql` — Tablas + ENUMs + índices.
2. `002_rls.sql` — Políticas de seguridad.
3. `003_functions.sql` — Función `cobrar_suscripcion()` + trigger de slots.

## 1.9 Problemas resueltos en sesión 1

### Bug 1: package name con mayúsculas
```
Could not create a project called "STREAMCRAFT" because of npm naming restrictions
```
**Fix:** Scaffold en carpeta temporal `listostream/`, mover contenido a `STREAMCRAFT/`.

### Bug 2: `asChild` no existe en base-ui
shadcn instaló `@base-ui/react` (no Radix). La API usa `render` prop:

❌ Antes:
```tsx
<DialogTrigger asChild>
  <Button>+ Nuevo Cliente</Button>
</DialogTrigger>
```

✅ Después:
```tsx
<DialogTrigger render={<Button />}>+ Nuevo Cliente</DialogTrigger>
```

### Bug 3: middleware → proxy (Next.js 16)
Next.js 16 deprecó `middleware.ts`. Renombrado a `proxy.ts` y la función exportada cambió de `middleware()` a `proxy()`.

### Bug 4: `onValueChange` en Select de base-ui
Tipo `(value: string | null) => void` incompatible con `Dispatch<SetStateAction<string>>`.
**Fix:** `onValueChange={v => setClienteId(v ?? '')}`.

### Bug 5: `permission denied for table clientes` (parcial)
Al intentar crear un cliente:
```
permission denied for table clientes
```

**Causa raíz:** Server Actions usaban `createClient` (anon key) y las políticas RLS originales usaban `auth.role() = 'authenticated'`, que no se evaluaba correctamente porque la sesión no se pasaba bien al servidor.

**Fixes aplicados:**
1. Cambio en RLS: `auth.role() = 'authenticated'` → `auth.uid() IS NOT NULL`.
2. Cambio en Server Actions: `createClient` (anon) → `createAdminClient` (service_role).

⚠️ El usuario reportó que el error persistía incluso después del fix. Se hardened el admin client en sesión 2 para fallar con error claro si la env var falta.

---

# PARTE 2 — Integración del diseño de Figma (sesión 2)

## 2.1 Análisis del Figma

El usuario compartió un link de Figma Make:
```
https://www.figma.com/make/ZUod8efuVfIuctKcIaMEOx/Elegant-Minimalist-Design-Concept
```

Resultó ser un **prototipo React completo** con:
- `App.tsx` — SPA con state-based view switching + AnimatePresence
- `Sidebar.tsx` — Sidebar colapsable con `layoutId="activeBar"` para indicador animado
- `Dashboard.tsx` — KPIs count-up + 3 zonas con mock data
- `ClientsView.tsx`, `InventoryView.tsx`, `TransactionsView.tsx`
- `theme.css` — Sistema completo de variables CSS (light + dark)

**Stack del Figma:** motion/react + lucide-react + sonner + Tailwind v4 + Plus Jakarta Sans.

## 2.2 Decisiones de arquitectura

| # | Decisión | Razón |
|---|---|---|
| 1 | "Validar Recargas Pendientes" → v2 | Requiere nueva tabla SQL y flujo de aprobación. Se reemplazó por "Últimas Recargas" (informativo). |
| 2 | Tema inicial → **Sistema** | Auto-detecta preferencia del SO. |
| 3 | Nombre app → **StreamCraft** | Confirmado por el usuario. |
| 4 | Arquitectura → Multi-route Next.js (no SPA) | Mantener URLs, refresh limpio, ya integrado con Supabase. |
| 5 | Animación entre vistas → `template.tsx` | Equivalente a AnimatePresence pero respetando rutas Next.js. |

## 2.3 Sistema de theming completo

**Paleta extraída del Figma → `app/globals.css`:**

```css
/* Light (default :root) */
--background: #f7f7fb;
--card: #ffffff;
--primary: #5048e0;
--border: rgba(0, 0, 0, 0.07);

/* Dark (.dark) */
--background: #07070f;
--card: #0e0e1c;
--primary: #7b70ff;
--border: rgba(123, 112, 255, 0.1); /* tinte violeta sutil */

/* Variables sidebar (independientes) */
--sidebar, --sidebar-primary, --sidebar-accent...

/* Radius */
--radius: 0.75rem; /* 12px */
```

**Tipografía:**
- Plus Jakarta Sans (via `next/font/google`, variable CSS `--font-jakarta`).
- `h1`: 1.375rem, weight 700, tracking -0.025em.
- Base: 15px.

## 2.4 Componentes nuevos creados

### Base UI (custom, sin shadcn)
- `components/ui/modal.tsx` — Modal con portal + AnimatePresence + Escape + scroll lock.
- `components/ui/form-input.tsx` — `FormInput` y `FormTextarea` con label y error.
- `components/ui/primary-button.tsx` — Botón con motion (whileHover/whileTap) y 4 variantes.

### Theme
- `components/theme-provider.tsx` — Wrapper de next-themes con `defaultTheme="system"`.

### Layout
- `components/sidebar.tsx` — Sidebar colapsable de 228px↔64px con:
  - Logo: cuadrado violeta con ícono Play.
  - Nav: 4 items con `usePathname()` para detectar ruta activa.
  - `layoutId="activeBar"` para barra vertical de 3px animada.
  - Toggle de tema cíclico (Sistema → Dark → Light → Sistema).
  - Botón Cerrar sesión + Colapsar.
- `app/(dashboard)/layout.tsx` — Layout con Sidebar + auth check.
- `app/(dashboard)/template.tsx` — Animación entre rutas (`x: 18→0`, 220ms).

### Dashboard
- `lib/hooks/use-count-up.ts` — Hook de count-up con cubic ease-out (1600ms).
- `components/dashboard/kpi-card.tsx` — Card con count-up + whileHover y={-3}.
- `components/dashboard/kpi-strip.tsx` — Grid de 3 KPIs:
  - Capital Operativo (suma saldos)
  - Ingresos / Mes (suma precios pactados)
  - Margen Mensual (ingresos - costos)
- `components/dashboard/zone-header.tsx` — Header de zona con dot pulsante y badge.
- `components/dashboard/red-zone.tsx` — Cortes pendientes (con AnimatePresence al confirmar) + Renovaciones 48h.
- `components/dashboard/yellow-zone.tsx` — Saldos críticos con progress bars animadas + Últimas recargas.
- `components/dashboard/green-zone.tsx` — 4 stats (slots libres, activos, morosos, cobrado mes).
- `components/dashboard/execute-billing-button.tsx` — Botón "Ejecutar Cobro" que llama `executeManualBilling`.

### Clientes
- `components/clientes/clientes-list.tsx` — Tabla responsiva con buscador.
- `components/clientes/add-cliente-dialog.tsx` — Modal con motion.
- `components/clientes/add-funds-dialog.tsx` — Modal de recarga con referencia bancaria.

### Inventario
- `components/inventario/inventory-stats.tsx` — 3 stats (total/ocupados/libres).
- `components/inventario/inventory-grid.tsx` — Grid de cuentas con stagger.
- `components/inventario/cuenta-card.tsx` — Card con barra de slots + visualización ●/○ + lista de suscripciones.
- `components/inventario/add-cuenta-dialog.tsx` — Modal completo (proveedor, capacidad, costo, renovación).
- `components/inventario/assign-slot-dialog.tsx` — Modal para asignar slot a cliente.

### Transacciones
- `components/transacciones/transactions-view.tsx` — Vista completa con:
  - 3 cards de KPI (recargado, consumido, balance neto).
  - Buscador + 4 filtros pill (Todos/Recarga/Consumo/Penalidad).
  - Tabla con badges de tipo coloreados.

### Auth
- `app/(auth)/login/page.tsx` — Login rebuilt con logo animado (spring + rotate) y card con sombra violeta sutil.

## 2.5 Server Action nueva

- `lib/actions/billing.ts` → `executeManualBilling()` — Replica del cron pero ejecutable desde el dashboard sin necesidad de `CRON_SECRET`. Devuelve `{ cobrados, suspendidos, errores, total }` para mostrar toast detallado.

## 2.6 Hardening del admin client

`lib/supabase/admin.ts` ahora valida explícitamente que las env vars existan:

```ts
if (!url) throw new Error('NEXT_PUBLIC_SUPABASE_URL no está configurado en .env.local')
if (!serviceKey) throw new Error('SUPABASE_SERVICE_ROLE_KEY no está configurado en .env.local — ...')
```

Esto convierte un error silencioso (`permission denied`) en uno explícito en consola del servidor, facilitando diagnosis futuras.

## 2.7 Cleanup

### Paquetes desinstalados
- `@base-ui/react` (reemplazado por componentes custom)
- `shadcn` (CLI, ya no necesario)
- `tw-animate-css` (no se usa)

### Archivos eliminados
```
components/ui/button.tsx
components/ui/badge.tsx
components/ui/card.tsx
components/ui/dialog.tsx
components/ui/dropdown-menu.tsx
components/ui/input.tsx
components/ui/label.tsx
components/ui/select.tsx
components/ui/separator.tsx
components/ui/sonner.tsx
components/ui/table.tsx
components/ui/tabs.tsx
components/ui/textarea.tsx
components.json (config de shadcn)
components/logout-button.tsx (ahora integrado en Sidebar)
```

### Paquetes finales en `package.json`
```json
{
  "dependencies": {
    "@supabase/ssr": "^0.10.2",
    "@supabase/supabase-js": "^2.105.3",
    "class-variance-authority": "^0.7.1",
    "clsx": "^2.1.1",
    "date-fns": "^4.1.0",
    "lucide-react": "^1.14.0",
    "motion": "^12.38.0",
    "next": "16.2.5",
    "next-themes": "^0.4.6",
    "react": "19.2.4",
    "react-dom": "19.2.4",
    "sonner": "^2.0.7",
    "tailwind-merge": "^3.5.0",
    "zod": "^4.4.3"
  }
}
```

---

## 📁 Estructura final de archivos

```
STREAMCRAFT/
├── app/
│   ├── (auth)/login/page.tsx           ← Login con motion
│   ├── (dashboard)/
│   │   ├── layout.tsx                  ← Sidebar + auth
│   │   ├── template.tsx                ← Transición entre vistas
│   │   ├── page.tsx                    ← Dashboard
│   │   ├── clientes/page.tsx
│   │   ├── inventario/page.tsx
│   │   └── transacciones/page.tsx
│   ├── api/cron/daily-billing/route.ts
│   ├── globals.css                     ← Variables tema light + dark
│   └── layout.tsx                      ← Root con ThemeProvider + Sonner
├── components/
│   ├── ui/
│   │   ├── modal.tsx
│   │   ├── form-input.tsx
│   │   └── primary-button.tsx
│   ├── dashboard/
│   │   ├── kpi-card.tsx
│   │   ├── kpi-strip.tsx
│   │   ├── zone-header.tsx
│   │   ├── red-zone.tsx
│   │   ├── yellow-zone.tsx
│   │   ├── green-zone.tsx
│   │   └── execute-billing-button.tsx
│   ├── clientes/
│   │   ├── clientes-list.tsx
│   │   ├── add-cliente-dialog.tsx
│   │   └── add-funds-dialog.tsx
│   ├── inventario/
│   │   ├── inventory-stats.tsx
│   │   ├── inventory-grid.tsx
│   │   ├── cuenta-card.tsx
│   │   ├── add-cuenta-dialog.tsx
│   │   └── assign-slot-dialog.tsx
│   ├── transacciones/
│   │   └── transactions-view.tsx
│   ├── sidebar.tsx
│   └── theme-provider.tsx
├── lib/
│   ├── supabase/
│   │   ├── client.ts                   ← Browser
│   │   ├── server.ts                   ← Server (cookies)
│   │   └── admin.ts                    ← Service role (con validación)
│   ├── actions/
│   │   ├── clients.ts
│   │   ├── subscriptions.ts
│   │   ├── cuentas.ts
│   │   └── billing.ts
│   ├── hooks/
│   │   └── use-count-up.ts
│   ├── types.ts
│   └── utils.ts
├── supabase/migrations/
│   ├── 001_schema.sql
│   ├── 002_rls.sql
│   └── 003_functions.sql
├── proxy.ts                            ← Auth middleware (Next 16)
├── vercel.json                         ← Cron schedule
├── .env.local                          ← Env vars locales
└── package.json
```

---

## 🎨 Animaciones implementadas

| Elemento | Animación |
|---|---|
| KPI count-up | 1600ms ease-out cúbico (`1 - (1-progress)³`) |
| Stagger de cards | `staggerChildren: 0.07, delayChildren: 0.05` |
| FadeUp inicial | `y: 18 → 0, opacity: 0 → 1`, 380ms ease custom |
| Progress bars | `width: 0 → valor`, 800ms ease-out con delay proporcional |
| Sidebar collapse | `width: 64 ↔ 228`, 300ms |
| Active nav indicator | `layoutId="activeBar"` con spring (stiffness 380) |
| Modal entrada | `scale: 0.95 → 1, y: 10 → 0, opacity: 0 → 1`, 180ms |
| Transición de vista | `x: 18 → 0`, 220ms |
| Cortes confirmados | `AnimatePresence` con `exit: height: 0` |
| Hover en cards | `y: -2` o `y: -3`, 180ms |
| Hover en botones | `scale: 1.03-1.08`, tap `scale: 0.93-0.97` |
| Dot pulsante | `animate-ping` (Tailwind) en zona roja con ítems |

---

## ⚙️ Variables de entorno necesarias

`.env.local`:
```
NEXT_PUBLIC_SUPABASE_URL=https://[project].supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
CRON_SECRET=random-string
```

Las dos públicas se exponen al cliente. La service role key y el cron secret solo viven en el servidor.

---

## 🚀 Cómo correr localmente

```bash
npm install
npm run dev
# Abre http://localhost:3000
```

Si el puerto 3000 está ocupado, Next.js usará 3001 automáticamente.

**Antes de la primera ejecución:**
1. Crear proyecto en Supabase.
2. Ejecutar las 3 migraciones SQL en orden.
3. Crear usuario admin en Supabase Auth → Users → Add user → Create new user.
4. Llenar `.env.local` con las 4 variables.

---

## 🔧 Comandos útiles

```bash
npm run dev      # Dev server con Turbopack
npm run build    # Build de producción
npm run start    # Iniciar build de producción
npm run lint     # ESLint
```

---

## 🐛 Errores resueltos durante la integración

### `permission denied for table X` — RESUELTO ✅

**Síntoma:** Al crear cliente o ejecutar cobro:
```
permission denied for table clientes
permission denied for table suscripciones_activas
```

**Diagnóstico:** Se creó un endpoint temporal `/api/diag` (ya eliminado) que devolvió:
```json
{
  "env": {
    "serviceKeyRole": "service_role",  // ✅ key correcta
    "serviceKeyLength": 219
  },
  "testQuery": {
    "ok": false,
    "error": "permission denied for table suscripciones_activas"
  }
}
```

**Causa raíz:** El error `permission denied for table` es un error de **GRANTS de PostgreSQL**, no de RLS. En este proyecto de Supabase, los GRANTs por defecto al rol `service_role` y `authenticated` no se aplicaron al crear las tablas (esto sucede en algunos proyectos de Supabase, especialmente más recientes o con configuraciones específicas).

**Fix aplicado:** Migración `004_grants.sql`:
```sql
GRANT USAGE ON SCHEMA public TO service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO service_role;
-- Idem para authenticated
-- + ALTER DEFAULT PRIVILEGES para tablas futuras
```

**Lección:** RLS y GRANTs son capas distintas. RLS controla qué filas ves dentro de una tabla; GRANTs controlan si puedes tocar la tabla en absoluto. El service_role bypassa RLS pero **necesita GRANT** explícito.

---

## 🐛 Pendientes diferidos a v2

1. **Validación de Recargas Pendientes** — Diferido a v2. Requiere:
   - Nueva tabla `recargas_pendientes` o columna en `transacciones`.
   - Flujo: cliente envía comprobante → admin aprueba/rechaza.
   - Actualmente la zona amarilla muestra "Últimas Recargas" (read-only).

2. **Portal de clientes** — Out of scope para v1. Solo existe el admin.

3. **Notificaciones WhatsApp automáticas** — V1 usa links `wa.me/?text=...` generados en el navegador. No hay envío automático.

4. **Toggle de tema con hydration mismatch** — Resuelto durante integración con `mounted` guard en `Sidebar`. Antes de mount, el ícono default es `Monitor` (matchea SSR). Después de mount, refleja `theme` real.

---

## ✅ Build status final

```
Route (app)
┌ ƒ /
├ ○ /_not-found
├ ƒ /api/cron/daily-billing
├ ƒ /clientes
├ ƒ /inventario
├ ○ /login
└ ƒ /transacciones

ƒ Proxy (Middleware)
```

**TypeScript:** ✅ Sin errores
**Build:** ✅ Compila limpio
**Rutas:** ✅ 7 rutas generadas

---

*Fin del work log. Cualquier cambio futuro se documenta como parte 3.*
