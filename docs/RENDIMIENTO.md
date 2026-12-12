# Pruebas de Rendimiento, Estrés y Capacidad · Proyecto Rosinelda

- **Fecha:** 2026-12-11
- **Entorno de benchmark:** SQLite/libSQL local con migraciones Drizzle (`0000` + `0001`), `PRAGMA foreign_keys = ON`, `PRAGMA journal_mode = WAL` y triggers de inmutabilidad activos.
- **Objetivo:** Medir planes de ejecución SQL, throughput bajo lecturas concurrentes, integridad bajo checkouts simultáneos y proyectar la capacidad en producción (Vercel `iad1` + Turso + Vercel Blob).

---

## 1. Planes de ejecución (`EXPLAIN QUERY PLAN`)

Todas las consultas críticas utilizan índices (**cero full-table scans**):

- **Dashboard ventas del día (`estado` + `created_at`):**
  `SEARCH ventas USING INDEX idx_ventas_estado_created (estado=? AND created_at>? AND created_at<?)`
- **Ventas por cajero (`usuario_id` + `created_at`):**
  `SEARCH ventas USING INDEX idx_ventas_usuario_created (usuario_id=? AND created_at>? AND created_at<?)`
- **Búsqueda de factura por número (`UNIQUE`):**
  `SEARCH facturas USING INDEX facturas_numero_unique (numero=?)`
- **Auditoría por entidad:**
  `SEARCH audit_log USING INDEX idx_audit_log_entidad (entidad=?)`

---

## 2. Estrés de lecturas concurrentes (Catálogo + Dashboard + Cotizar)

| Sesiones concurrentes | Tiempo total | Throughput (RPS) | p50 | p95 | p99 | Errores |
|---:|---:|---:|---:|---:|---:|---:|
| **10** | 25.8 ms | 387 req/s | 23.4 ms | 25.6 ms | 25.6 ms | 0 |
| **50** | 24.3 ms | 2,058 req/s | 17.6 ms | 24.1 ms | 24.3 ms | 0 |
| **100** | 38.2 ms | 2,619 req/s | 26.6 ms | 37.9 ms | 38.1 ms | 0 |
| **200** | 78.7 ms | 2,541 req/s | 58.3 ms | 77.7 ms | 77.8 ms | 0 |

---

## 3. Estrés de escritura concurrente (30 checkouts en el mismo milisegundo)

Escenario: **30 cajas simultáneas** intentando vender un producto con stock exacto para 10 unidades (`1000g`, consumo `100g/unidad`).

- **Integridad de datos:** **100 % preservada**
  - Stock final: `900g` (**nunca negativo**).
  - Facturas totales: `51` · Secuenciales únicos: `51` (**cero duplicados**).
- **Contención observada:**
  - En el mismo milisegundo: 1 checkout aprobado y 29 rechazados por `SQLITE_BUSY` (p50 = 20.3 ms, p95 = 20.4 ms).
  - **Causa:** SQLite/libSQL es *single-writer* y la tabla `secuencias` serializa la numeración correlativa de facturas.

---

## 4. Capacidad estimada en Producción (Vercel `iad1` + Turso + Vercel Blob)

| Componente / Flujo | Consultas BD | Latencia estimada | Sesiones concurrentes soportadas |
|---|---:|---:|---|
| **Sitio público (`/`, `/menu`, `/promociones`)** | 3 en paralelo | 60 – 150 ms | **500 – 2,000+ usuarios simultáneos** |
| **Imágenes / Video (`/api/media` → Vercel Blob)** | 0 | 15 – 35 ms (CDN HIT) / 90 – 150 ms (MISS) | **Miles de usuarios** (cabeceras `Vercel-CDN-Cache-Control: immutable` de 1 año) |
| **Panel y Dashboard (`/api/dashboard`, `/api/facturas`)** | 5 en paralelo / 2 en paralelo | 80 – 200 ms | **100 – 300 usuarios autenticados** |
| **Checkout POS (`/api/ventas/checkout`)** | 1 transacción atómica (~8–12 statements) | 200 – 450 ms | **1 – 8 cajas simultáneas** sin contención |
