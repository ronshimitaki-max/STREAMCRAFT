# Tests

Dos capas de tests cubren la lógica crítica de StreamCraft:

## 1. Tests TypeScript (Vitest) — `tests/*.test.ts`

Cubren la lógica pura sin dependencias externas:

- `utils.test.ts` — formato de DOP, cálculo de días restantes, generación de links WhatsApp
- `schemas.test.ts` — validaciones Zod (teléfono RD, recargas, asignaciones, cuentas, clientes)
- `crypto.test.ts` — cifrado AES-256-GCM, roundtrip, detección de tampering

### Correr

```bash
npm test            # corre una vez y termina
npm run test:watch  # modo watch — re-corre al guardar cambios
```

No requieren BD ni servicios externos. Corren en segundos.

## 2. Tests SQL — `tests/sql/*.sql`

Cubren el **motor de cobro** (`cobrar_suscripcion()`) — código crítico que mueve dinero real.

Cada test:
1. Empieza con `BEGIN;` (inicia transacción)
2. Crea fixtures (cliente, cuenta, suscripción) con prefijo `TEST_`
3. Llama a la función bajo prueba
4. Verifica resultado con `RAISE EXCEPTION` si falla, `RAISE NOTICE` si pasa
5. Termina con `ROLLBACK;` (revierte todo — **NO queda data de prueba**)

### Tests disponibles

| Archivo | Escenario |
|---|---|
| `01_cobrar_exitoso.sql` | Saldo suficiente → COBRADO, descuenta, registra transacción, fecha +30d |
| `02_cobrar_insuficiente.sql` | Saldo insuficiente → SUSPENDIDO, marca moroso, sin transacción |
| `03_cobrar_saldo_exacto.sql` | Saldo == precio → COBRADO, saldo queda en 0 (edge case) |
| `04_cobrar_id_inexistente.sql` | UUID que no existe → ERROR_NOT_FOUND |
| `05_cobrar_dos_meses_seguidos.sql` | 2 cobros consecutivos → saldo y fecha avanzan correctamente |

### Correr

Pega el contenido de cada `.sql` en **Supabase → SQL Editor → Run**.

Resultado esperado:
- ✅ **Pasa**: ves `NOTICE: Test PASSED: ...` en el output panel
- ❌ **Falla**: ves `ERROR: FAILED: ...` con descripción específica

### Cuándo correrlos

- Después de modificar `cobrar_suscripcion()` o cualquier otro trigger/función SQL
- Antes de un release o deploy importante
- Cuando dudes si un cambio rompió la lógica de cobranza
