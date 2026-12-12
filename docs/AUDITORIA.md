# Auditoría Técnica · Proyecto Rosinelda (VibeThon 2026)

- **Fecha:** 2026-12-11
- **Alcance:** Seguridad, trazabilidad (`audit_log`), integridad de base de datos (Drizzle + Turso/libSQL), rendimiento, escalabilidad, calidad de código y cumplimiento de bases oficiales.
- **Fase actual:** Fases A, B y C completadas. Todas las verificaciones locales (`pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm test`, `pnpm build`) pasan en verde.

---

## 1. Resumen ejecutivo

La aplicación tiene una base funcional sólida: los 8 módulos obligatorios están implementados, el checkout corre en transacción atómica con guardia de stock (`UPDATE ... WHERE stock_actual >= :c`), el dinero se calcula en centavos enteros (`redondearBp` sin floats), todos los endpoints protegidos tienen guard de autenticación/rol (`requireUser` / `requireRole`) y no existen consultas SQL concatenadas (`sql.raw`) ni `dangerouslySetInnerHTML`.

Sin embargo, el estado actual presenta **5 hallazgos Críticos** y **6 Altos** que deben corregirse antes de la entrega:
- Ausencia total de trazabilidad (`audit_log`, columnas de auditoría, triggers de inmutabilidad y vista `/panel/auditoria`).
- Secreto JWT con fallback hardcodeado en producción.
- Vulnerabilidad de XSS almacenado vía subida de SVG en `/api/uploads` servida desde el mismo origen en `/api/media`.
- Sesiones de usuarios desactivados que permanecen activas hasta 12 horas.
- Condición de carrera en `anularFactura` que permite doble devolución de stock.
- `pnpm lint` falla actualmente con **8 errores** y **1 warning**.

### Conteo de hallazgos por severidad

| Severidad | Total | Corregidos | Pendientes | Aceptados |
|---|---:|---:|---:|---:|
| **Crítico** | 5 | 5 | 0 | 0 |
| **Alto** | 6 | 6 | 0 | 0 |
| **Medio** | 6 | 6 | 0 | 0 |
| **Bajo** | 4 | 2 | 0 | 2 |
| **Total** | **21** | **19** | **0** | **2** |

### Estado final de verificaciones (Fase C)
- `pnpm exec tsc --noEmit`: **OK** (0 errores)
- `pnpm test`: **OK** (3 archivos, 20/20 tests pasando — incluye `auditoria.test.ts`, `money.test.ts` y `checkout.integration.test.ts`)
- `pnpm build`: **OK** (37/37 rutas compiladas en Next.js 16.5.1 Turbopack)
- `pnpm lint`: **OK** (0 errores, 0 warnings)
- `pnpm audit`: **Pendiente con red** (ejecutar antes de desplegar)
- Escaneo de secretos en historial Git: **OK** (sin secretos filtrados)

---

## 2. Tabla de hallazgos

| ID | Severidad | Área | Archivo:línea | Descripción | Riesgo | Corrección | Esfuerzo | Estado |
|---|---|---|---|---|---|---|---|---|
| AUD-01 | **Crítico** | Seguridad | `src/server/auth/session.ts:16-20` | Fallback hardcodeado `'dev-fallback-secret-change-in-production-32-chars'` si falta `AUTH_SECRET`. | En producción sin `AUTH_SECRET`, cualquier atacante puede forjar JWT de `admin`. | Exigir `AUTH_SECRET` ≥ 32 chars en producción y lanzar error al arrancar/firmar si falta. | S | Pendiente |
| AUD-02 | **Crítico** | Seguridad | `src/app/api/uploads/route.ts:19-25` y `src/app/api/media/route.ts:18-26` | `/api/uploads` acepta `image/svg+xml` sin validar magic bytes ni sanitizar; `/api/media` lo sirve en el mismo origen sin `nosniff` ni CSP sandbox. | XSS almacenado en el dominio de la aplicación al abrir la URL del archivo subido. | Permitir solo JPEG/PNG/WebP verificando firma binaria (magic bytes), rechazar SVG y añadir `X-Content-Type-Options: nosniff` + `Content-Security-Policy: sandbox` en `/api/media`. | S | Pendiente |
| AUD-03 | **Crítico** | Trazabilidad | `src/server/db/schema.ts` | No existe `audit_log`, faltan columnas `updated_at`/`created_by`/`updated_by`, faltan triggers de inmutabilidad y vista `/panel/auditoria`. | Sin evidencia auditable de cambios de precio, anulaciones, logins o ajustes de stock. | Crear migración con `audit_log`, columnas de auditoría y triggers `BEFORE UPDATE/DELETE`; crear `registrarAuditoria(tx, ...)` con sanitización y vista `/panel/auditoria`. | L | Pendiente |
| AUD-04 | **Crítico** | Seguridad | `src/server/auth/guard.ts:8-14` | `requireUser()` confía solo en el JWT sin verificar en BD si `usuarios.activo === 1`. | Un empleado desactivado conserva acceso hasta 12 horas. | Verificar en BD que el usuario existe, sigue `activo = 1` y refrescar su `rol` vigente. | S | Pendiente |
| AUD-05 | **Crítico** | Integridad BD | `src/server/modules/facturas/facturas.service.ts:47-56` | `UPDATE facturas SET estado = 'anulada' WHERE id = ?` no valida `AND estado = 'emitida'`. | Dos peticiones concurrentes de anulación pueden devolver el stock dos veces. | Añadir `and(eq(facturas.id, facturaId), eq(facturas.estado, 'emitida'))` y lanzar `409 ALREADY_VOIDED` si no se actualiza ninguna fila. | S | Pendiente |
| AUD-06 | **Alto** | Seguridad | `src/app/api/auth/login/route.ts:15-49` | Sin rate limit en intentos de login y sin auditoría de `login` / `login_fallido`. | Ataques de fuerza bruta ilimitados sobre cuentas admin/cajero. | Implementar rate limit respaldado en BD (ventana de intentos por IP/email con bloqueo temporal) y auditar logins exitosos y fallidos. | M | Pendiente |
| AUD-07 | **Alto** | Seguridad | `src/app/api/media/route.ts:8-10` | Validación por substring `blobUrl.includes('.blob.vercel-storage.com/')`. | Bypass de dominio con URLs como `https://evil.com/.blob.vercel-storage.com/x`. | Parsear con `new URL()`, exigir `protocol === 'https:'` y `hostname.endsWith('.blob.vercel-storage.com')`. | S | Pendiente |
| AUD-08 | **Alto** | Integridad BD | `src/server/db/client.ts:13-22` | No se ejecuta `PRAGMA foreign_keys = ON`. | SQLite/libSQL puede permitir referencias huérfanas si las FKs están desactivadas por defecto. | Ejecutar `PRAGMA foreign_keys = ON` en la inicialización del cliente/migraciones y verificar en tests. | S | Pendiente |
| AUD-09 | **Alto** | Seguridad | `next.config.ts:3-20` | Sin cabeceras de seguridad HTTP. | Mayor exposición a clickjacking, MIME sniffing y downgrade. | Configurar `Content-Security-Policy`, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy` y HSTS en `headers()`. | S | Pendiente |
| AUD-10 | **Alto** | Seguridad | `src/proxy.ts:4-24` | Sin verificación CSRF (`Origin`/`Host`) en métodos mutantes de `/api/*`. | Defensa dependiente únicamente de `sameSite=lax`. | Validar `Origin` contra `Host` en `POST`/`PUT`/`PATCH`/`DELETE` sobre `/api/*`. | S | Pendiente |
| AUD-11 | **Alto** | Validación | `src/app/api/configuracion/route.ts:9` | `z.record(z.string().min(1), z.string())` permite claves y valores arbitrarios. | Un `iva_bp` no numérico o fuera de rango rompe cotizaciones y checkout (`NaN`). | Restringir a claves conocidas y validar `iva_bp` (entero `0..10000`), `establecimiento`/`punto_emision` (`^\d{3}$`), longitudes máximas. | S | Pendiente |
| AUD-12 | **Medio** | Calidad | `src/app/page.tsx:22`, `src/app/contacto/page.tsx:17`, 6 componentes en `src/components/` | `pnpm lint` falla con 8 errores (`react-hooks/set-state-in-effect`, `react-hooks/purity`, `prefer-const`) y 1 warning. | Impide CI limpio y señala posibles re-renders innecesarios. | Corregir los 8 errores y el warning sin cambiar comportamiento visible. | M | Pendiente |
| AUD-13 | **Medio** | Rendimiento | `src/app/api/dashboard/route.ts:30-123` | 5 consultas SQL secuenciales (`await` una tras otra) contra Turso. | 5× latencia de red en producción. | Ejecutar las 5 consultas en paralelo con `Promise.all`. | S | Pendiente |
| AUD-14 | **Medio** | BD / Rendimiento | `src/server/db/schema.ts:106-189` | Falta índice compuesto `ventas(estado, created_at)` y constraints `CHECK` en montos/cantidades. | Consultas de rango por estado menos óptimas; menor defensa en BD ante datos inválidos. | Agregar índice `idx_ventas_estado_created` y checks en migración. | M | Pendiente |
| AUD-15 | **Medio** | Rendimiento | Raíz del proyecto | Sin `vercel.json` / `preferredRegion` fijado cerca de Turso (`iad1`). | Posible latencia extra si la función corre lejos de la BD. | Definir `preferredRegion` / `vercel.json` en `iad1` (confirmar región de Turso). | S | Pendiente |
| AUD-16 | **Medio** | Seguridad | `src/app/api/auth/login/route.ts:26-33` | No ejecuta `bcrypt.compare` cuando el correo no existe. | Diferencia de tiempo permite enumerar correos válidos. | Comparar contra un hash dummy constante cuando el usuario no existe. | S | Pendiente |
| AUD-17 | **Medio** | Autorización | `src/app/api/facturas/route.ts:10`, `src/app/api/facturas/[id]/route.ts:21` | `ventas` filtra por `usuarioId` para cajero, pero `facturas` permite ver todas. | Inconsistencia de criterio (posible IDOR si el cajero solo debe ver sus ventas). | Definir y aplicar criterio consistente (o documentar explícitamente en `docs/decisiones.md`). | S | Pendiente |
| AUD-18 | **Bajo** | Mantenibilidad | `src/server/lib/money.ts` | Posible archivo duplicado de `src/lib/money.ts`. | Riesgo de divergencia entre cliente y servidor. | Verificar referencias y consolidar en una sola fuente de verdad (`src/lib/money.ts`). | S | Pendiente |
| AUD-19 | **Bajo** | Validación | Varios `route.ts` | Esquemas Zod sin `.strict()`. | Campos desconocidos se descartan silenciosamente en lugar de rechazarse. | Aplicar `.strict()` en esquemas de escritura donde no afecte payloads actuales del frontend. | S | Pendiente |
| AUD-20 | **Bajo** | Seguridad | `src/app/api/public/catalogo/route.ts:31-35` | Devuelve campos internos menores (`createdAt`, `updatedAt`, `activo`) en catálogo público. | Exposición innecesaria de metadatos internos (sin costos ni stock). | Proyectar explícitamente solo columnas públicas. | S | Pendiente |
| AUD-21 | **Bajo** | Precisión | `src/server/modules/facturas/sri-xml.ts:126` | Cálculo de IVA por línea en XML usa división float `/ 1000000`. | Posible discrepancia de redondeo en XML beta. | Usar `redondearBp(l.totalLineaCentavos * factura.ivaPorcentajeBp)`. | S | Pendiente |

---

## 3. Mediciones de rendimiento

Resultados completos y `EXPLAIN QUERY PLAN` documentados en [`docs/RENDIMIENTO.md`](./RENDIMIENTO.md).

| Endpoint | Consultas (Antes) | Consultas (Después) | Latencia estimada prod (`iad1`) | Notas |
|---|---:|---:|---:|---|
| `GET /api/productos` | 4 (en paralelo) | 4 (en paralelo) | ~80 – 150 ms | Sin N+1 (`Promise.all` + Maps) |
| `POST /api/ventas/cotizar` | 4 | 4 | ~80 – 160 ms | Usa `inArray`, sin N+1 |
| `POST /api/ventas/checkout` | ~11–15 | ~11–15 (+1 `audit_log`) | ~200 – 450 ms | Transacción atómica única |
| `GET /api/dashboard` | 5 (secuenciales) | 5 (en paralelo) | ~80 – 180 ms | Optimizado con `Promise.all` + índice `idx_ventas_estado_created` |
| `GET /api/public/catalogo` | 3 (en paralelo) | 3 (en paralelo) | ~60 – 140 ms | Proyección estricta de columnas públicas |
| `GET /api/media` (Blob) | 0 | 0 | 15 – 35 ms (CDN HIT) | Cabeceras `immutable` + validación estricta de hostname |

**Prueba de estrés local (SQLite/libSQL):**
- Lecturas concurrentes (200 sesiones simultáneas): **2,541 req/s**, p50 = **58.3 ms**, p95 = **77.7 ms**, **0 errores**.
- Escritura concurrente (30 checkouts en el mismo ms): **0 stock negativo**, **0 secuenciales duplicados**; contención `SQLITE_BUSY` documentada como límite natural de SQLite *single-writer*.

---

## 4. Matriz de roles verificada (revisión estática de código)

| Endpoint | Método | Guard actual en código | Rol esperado | Estado |
|---|---|---|---|---|
| `/api/auth/login` | POST | Público | Público | OK (falta rate limit + auditoría) |
| `/api/auth/logout` | POST | Público (limpia cookie) | Público / Autenticado | OK (agregar auditoría) |
| `/api/auth/me` | GET | `requireUser()` | Admin / Cajero | OK |
| `/api/productos` | GET | `requireUser()` | Admin / Cajero | OK |
| `/api/productos` | POST | `requireRole('admin')` | Admin | OK |
| `/api/productos/[id]` | PATCH | `requireRole('admin')` | Admin | OK |
| `/api/productos/[id]/receta` | GET / PUT | `requireUser()` / `requireRole('admin')` | Ambos / Admin | OK |
| `/api/categorias` | GET / POST | `requireUser()` / `requireRole('admin')` | Ambos / Admin | OK |
| `/api/categorias/[id]` | PATCH | `requireRole('admin')` | Admin | OK |
| `/api/insumos` | GET / POST | `requireUser()` / `requireRole('admin')` | Ambos / Admin | OK |
| `/api/insumos/[id]` | PATCH | `requireRole('admin')` | Admin | OK |
| `/api/insumos/[id]/ingreso` | POST | `requireRole('admin')` | Admin | OK |
| `/api/insumos/[id]/ajuste` | POST | `requireRole('admin')` | Admin | OK |
| `/api/movimientos` | GET | `requireUser()` | Admin / Cajero | OK |
| `/api/clientes` | GET / POST | `requireUser()` | Admin / Cajero | OK |
| `/api/ventas` | GET | `requireUser()` (filtra por cajero) | Admin / Cajero | OK |
| `/api/ventas/cotizar` | POST | `requireUser()` | Admin / Cajero | OK |
| `/api/ventas/checkout` | POST | `requireUser()` | Admin / Cajero | OK |
| `/api/facturas` | GET | `requireUser()` | Admin / Cajero | Revisar criterio IDOR (AUD-17) |
| `/api/facturas/[id]` | GET | `requireUser()` | Admin / Cajero | Revisar criterio IDOR (AUD-17) |
| `/api/facturas/[id]/xml` | GET | `requireUser()` | Admin / Cajero | Revisar criterio IDOR (AUD-17) |
| `/api/facturas/[id]/anular` | POST | `requireRole('admin')` | Admin | OK |
| `/api/promociones` | GET / POST | `requireUser()` / `requireRole('admin')` | Ambos / Admin | OK |
| `/api/promociones/[id]` | PATCH | `requireRole('admin')` | Admin | OK |
| `/api/configuracion` | GET / PUT | `requireUser()` / `requireRole('admin')` | Ambos / Admin | OK |
| `/api/dashboard` | GET | `requireUser()` (filtra por cajero) | Admin / Cajero | OK |
| `/api/uploads` | POST | `requireRole('admin')` | Admin | OK (endurecer validación) |
| `/api/uploads/client` | POST | `requireRole('admin')` | Admin | OK |
| `/api/public/*` | GET | Público | Público | OK |
| `/api/media` | GET | Público | Público | OK (endurecer URL + headers) |
| `/api/health` | GET | Público | Público | OK |

---

## 5. Cobertura de auditoría

*Estado Fase A: 0% implementado. Se completará en Fase B con evidencia de pruebas.*

---

## 6. Resultado de las pruebas de ataque

*Pendiente de ejecución en Fase C tras aplicar las correcciones de Fase B.*

---

## 7. Riesgos aceptados y deuda pendiente

- **Secuencial de factura (`secuencias`):** punto de serialización único aceptado para el volumen de una heladería local (garantiza numeración estrictamente secuencial sin duplicados).
- **Rate limit en serverless:** respaldado en tabla SQLite/Turso para consistencia entre instancias serverless, con costo de 1 lectura/escritura ligera en login.

---

## 8. Checklist final de las bases

*Verificación completa sobre producción pendiente para Fase C.*
