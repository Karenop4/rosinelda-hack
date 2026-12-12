# La Rosinelda · Plataforma de Gestión y Sitio Promocional (VibeThon 2026)

> **URL de producción:** *(reemplaza con tu URL de Vercel, ej. `https://la-rosinelda.vercel.app`)*

Aplicación web responsiva (celular y computador) desarrollada para el reto **VibeThon 2026 · Reto Rosinelda** (IEEE Computer Society UTN SBC), que integra en un solo proyecto el **sistema de gestión** (catálogo, punto de venta, pago simulado, facturación imprimible, inventario por recetas, panel de gestión y control de roles) y el **sitio promocional público** de **La Rosinelda** (heladería, frutería y cafetería artesanal de Ibarra, Imbabura, Ecuador, desde 1988).

---

## 1. Credenciales de demostración y tarjetas de prueba

| Rol | Correo | Contraseña | Acceso |
|---|---|---|---|
| **Administrador** | `admin@rosinelda.test` | `Admin2026!` | Acceso total (catálogo, precios, recetas, inventario, anulaciones, promociones, configuración de IVA, dashboard y POS) |
| **Cajero** | `cajero@rosinelda.test` | `Cajero2026!` | Punto de venta, cobro, consulta e impresión de facturas, consulta de inventario (solo lectura) y sus ventas del día |

### Reglas del simulador de pagos
- **Efectivo:** requiere `monto recibido >= total`; calcula el vuelto automáticamente.
- **Tarjeta (últimos 4 dígitos):**
  - `0000` → **Rechazada** (*Fondos insuficientes (simulado)*)
  - `1111` → **Rechazada** (*Tarjeta bloqueada (simulado)*)
  - Cualquier otra combinación de 4 dígitos (ej. `4242`) → **Aprobada**
- **Transferencia:** requiere número de referencia alfanumérico (6–20 caracteres).

---

## 2. Stack técnico

| Capa | Tecnología | Motivo |
|---|---|---|
| Framework | Next.js 16 (App Router, TypeScript estricto) | Un solo proyecto para frontend SSR/dinámico y API REST en Vercel |
| Gestor de paquetes | `pnpm` | Determinismo y velocidad |
| Estilos | Tailwind CSS v4 + variables CSS | Paleta oficial centralizada en `src/app/globals.css` |
| Iconos / Notificaciones | `lucide-react`, `sonner` | Feedback claro en español y accesibilidad |
| ORM y Base de datos | Drizzle ORM + `@libsql/client` + **Turso** | Transacciones atómicas ACID en SQLite/libSQL y tipado estricto |
| Almacenamiento | **Vercel Blob** (`@vercel/blob`) | Fotos reales de productos, promociones y video promocional |
| Validación | Zod | Validación estricta de entrada en cada endpoint REST |
| Autenticación | `jose` (JWT HS256 en cookie `httpOnly`) + `bcryptjs` | Sin proveedores externos, control de roles en servidor y middleware |
| Gráficos / QR | `recharts`, `qrcode` | Métricas visuales del dashboard y QR de demostración en tickets |
| Pruebas | Vitest | Tests unitarios de dinero y tests de integración transaccional |

---

## 3. Mapa de la base de datos (Turso)

```mermaid
erDiagram
    usuarios ||--o{ ventas : "registra"
    usuarios ||--o{ movimientos_inventario : "ejecuta"
    usuarios ||--o{ intentos_pago : "procesa"
    usuarios ||--o{ facturas : "anula"

    categorias ||--o{ productos : "agrupa"
    productos ||--o{ recetas : "consume"
    insumos ||--o{ recetas : "forma parte de"
    insumos ||--o{ movimientos_inventario : "registra"

    clientes ||--o{ ventas : "compra"
    clientes ||--o{ facturas : "titular"

    ventas ||--|{ venta_detalle : "contiene"
    productos ||--o{ venta_detalle : "vendido en"
    ventas ||--|| facturas : "genera"
    ventas ||--o{ intentos_pago : "asocia"
    ventas ||--o{ movimientos_inventario : "descuenta"
    facturas ||--o{ movimientos_inventario : "devuelve al anular"

    productos ||--o{ promociones : "aplica a"
```

### Decisiones clave de diseño
- **Dinero en centavos enteros (`INTEGER`):** elimina errores de coma flotante (`0.1 + 0.2`).
- **Copias de precio y nombre en `venta_detalle`:** editar un producto no altera facturas históricas.
- **`intentos_pago` separado de `ventas`:** una venta **solo existe si el pago fue aprobado**; los intentos rechazados se auditan con `venta_id = NULL`.
- **Insumos en unidad base entera (`g`, `ml`, `unidad`) + `CHECK (stock_actual >= 0)`:** última defensa contra stock negativo.
- **Movimientos inmutables (`movimientos_inventario`):** nunca se editan ni borran; las anulaciones crean movimientos `devolucion_anulacion`.
- **Secuencia atómica (`secuencias`):** garantiza números de factura consecutivos (`001-001-000000001`) sin duplicados.

---

## 4. Flujo de venta atómica

```mermaid
sequenceDiagram
    participant POS as POS (Cliente)
    participant API as POST /api/ventas/checkout
    participant DB as Turso (SQLite)

    POS->>API: checkoutId, clienteId, lineas, descuento, pago
    API->>DB: Verificar idempotencia por checkoutId
    API->>DB: Leer productos activos, recetas, stock e IVA vigente
    API->>API: Recalcular totales en centavos (nunca confía en el cliente)
    API->>API: Pre-verificar stock y simular pago
    alt Pago rechazado (ej. tarjeta 0000)
        API->>DB: INSERT intentos_pago (estado='rechazado', venta_id=NULL)
        API-->>POS: 402 PAGO_RECHAZADO (sin crear venta)
    else Pago aprobado
        API->>DB: BEGIN TRANSACTION
        API->>DB: UPDATE insumos SET stock_actual = stock_actual - c WHERE stock_actual >= c
        API->>DB: INSERT ventas + venta_detalle + movimientos_inventario
        API->>DB: UPDATE secuencias + INSERT facturas + INSERT intentos_pago
        API->>DB: COMMIT
        API-->>POS: 201 Created (venta, factura, vuelto)
    end
```

---

## 5. Reglas de cálculo (`src/lib/money.ts`)
1. `total_linea = precio_unitario_centavos × cantidad`
2. `subtotal = Σ total_linea`
3. Descuento: porcentaje (`redondearBp(subtotal × pct_bp)`) o monto (`min(monto, subtotal)`).
4. `base_imponible = subtotal − descuento`
5. `iva = redondearBp(base_imponible × iva_bp)` — el IVA se calcula **una sola vez sobre la base** (15 % por defecto, configurable).
6. `total = base_imponible + iva`
7. Redondeo mitad hacia arriba sobre enteros: `Math.floor((numerador + 5000) / 10000)`.

---

## 6. Roles y permisos

| Acción | Admin | Cajero |
|---|---|---|
| Vender (POS), cobrar, constructor de helado | ✅ | ✅ |
| Consultar e imprimir facturas (80 mm / A4 + QR) | ✅ | ✅ |
| Anular factura (con motivo y devolución de stock) | ✅ | ❌ (`403` en API) |
| Consultar inventario | ✅ | ✅ (solo lectura) |
| Crear/editar catálogo, precios, recetas e imágenes | ✅ | ❌ (`403` en API) |
| Ingresos y ajustes de inventario | ✅ | ❌ (`403` en API) |
| Promociones y configuración (IVA, datos del local) | ✅ | ❌ (`403` en API) |
| Panel de gestión (Dashboard) | ✅ Completo | ✅ Sus ventas del día |

---

## 7. Identidad Visual y Vibe Pack
- **Logotipo oficial:** `public/vibe/logo.svg` (`rosinelda_logo_Color.svg`), presente en el sitio público, login, sidebar del panel y comprobantes imprimibles.
- **Paleta oficial de 7 colores HEX** definida exclusivamente en variables CSS en `src/app/globals.css`:
  `#61340E` (Marrón principal), `#875C38` (Marrón claro), `#D9C090` (Beige), `#BB1F34` (Rojo), `#FBD356` (Amarillo), `#7DCBE3` (Celeste), `#FFFFFF` (Blanco crema).
- **Tipografía:** `Open Sans` (respaldo web oficial indicado en la Guía Visual de La Rosinelda).
- **Micro-animación interactiva:** `src/components/vibe/vibe-scoop-badge.tsx` visible en el Hero del sitio público y en el sidebar del panel (respeta `prefers-reduced-motion`).

---

## 8. Uso de herramientas de IA
- **Herramienta:** Antigravity (asistente agéntico de desarrollo).
- **Tareas asistidas:** diseño del esquema Drizzle, implementación de servicios transaccionales, tests unitarios y de integración con Vitest, endpoints REST, interfaz responsiva y carga de medios a Vercel Blob.
- **Revisión y corrección manual:** configuración de variables de entorno en Turso/Vercel, verificación de permisos por rol en API, corrección de carga de `.env.local` en ESM para `seed.ts`, soporte de Vercel Blob privado vía `/api/media`, ajuste proporcional del logo SVG oficial y pruebas en producción por fase.

---

## 9. Instalación local, migraciones, seed y tests

```bash
# 1. Instalar dependencias
pnpm install

# 2. Configurar variables de entorno (.env.local basado en .env.example)
cp .env.example .env.local

# 3. Aplicar migraciones en Turso
pnpm db:migrate

# 4. Cargar datos de demostración (idempotente; usa -- --reset para reiniciar)
pnpm db:seed

# 5. (Opcional) Subir fotos reales y video de La Rosinelda a Vercel Blob
pnpm exec tsx --env-file=.env.local scripts/upload-media.ts

# 6. Ejecutar tests unitarios y de integración (14 tests)
pnpm test

# 7. Iniciar en desarrollo
pnpm dev
```

---

## 10. Guion de prueba para el jurado (8 módulos)
1. **Sitio público (`/`, `/menu`, `/promociones`, `/contacto`):** navegar sin login, ver video promocional, *Helado del día*, menú con IVA incluido y promociones vigentes (la vencida no aparece).
2. **Acceso por rol (`/login`):** entrar como **Cajero**, confirmar que no ve Catálogo ni botones de edición en Inventario (y que `PATCH /api/productos/1` responde `403`).
3. **Catálogo (`/panel/catalogo` como Admin):** cambiar el precio de un producto o subir una imagen → verificar el cambio inmediato en `/panel/pos` y `/menu`.
4. **POS + Constructor de helado (`/panel/pos`):** armar un pedido, aplicar descuento y cobrar en **efectivo** → verificar vuelto y factura `001-001-000000001`.
5. **Pago simulado rechazado:** intentar cobrar con tarjeta `0000` → verificar rechazo (*Fondos insuficientes*) sin crear venta.
6. **Inventario (`/panel/inventario`):** verificar alertas de stock bajo, registrar un ingreso y revisar el **Historial de movimientos** (salidas automáticas por receta).
7. **Facturación (`/panel/facturas`):** abrir una factura, probar impresión **80 mm / A4 con QR** y **anular** con motivo → verificar sello `ANULADA` y devolución exacta del stock.
8. **Panel de gestión (`/panel`) y Configuración (`/panel/configuracion`):** confirmar que las métricas coinciden con las ventas completadas y probar cambiar el IVA para nuevas ventas.


---

## Seguridad, Auditoría, Empleados y Rendimiento

El proyecto fue sometido a una auditoría técnica completa de seguridad, integridad de BD, trazabilidad y rendimiento:

- **Trazabilidad inmutable (`audit_log`):** registro transaccional de ventas, anulaciones, cambios de precio, ingresos/ajustes de stock, configuración, empleados y accesos (`login`/`login_fallido`/`logout`), protegido con triggers SQLite `BEFORE UPDATE/DELETE` y vista de solo lectura en `/panel/auditoria` (solo `admin`).
- **Gestión de empleados (`/panel/usuarios`):** alta, edición y activación/desactivación de cajeros y administradores con soft delete y validación de usuario activo en cada sesión.
- **Seguridad:** `AUTH_SECRET` obligatorio en producción, rate limit de login en BD (5 intentos / 15 min), validación de magic bytes en `/api/uploads` (sin SVG), proxy `/api/media` endurecido, protección CSRF `Origin`/`Host`, `PRAGMA foreign_keys = ON` y cabeceras HTTP de seguridad en `next.config.ts`.
- **Rendimiento y capacidad:** consultas críticas respaldadas por índices verificados con `EXPLAIN QUERY PLAN`, dashboard paralelizado (`Promise.all`), región fijada en `iad1` (`vercel.json`) y caché CDN `immutable` en `/api/media`. En pruebas locales: **2,541 req/s** en lecturas con 200 sesiones concurrentes (0 errores) y **100 % de integridad** en checkouts concurrentes.

### Documentación técnica (`docs/`)
- [Auditoría técnica completa](./docs/AUDITORIA.md)
- [Pruebas de rendimiento, estrés y capacidad](./docs/RENDIMIENTO.md)
- [Mapa de base de datos](./docs/db-map.md)
- [Decisiones de arquitectura](./docs/decisiones.md)
