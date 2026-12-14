# Manual de Usuario Completo · Plataforma La Rosinelda

> **Sistema integral de Gestión y Sitio Promocional**  
> **La Rosinelda** · Heladería, Frutería y Cafetería Artesanal · Ibarra, Imbabura, Ecuador (desde 1988)  
> **URL de producción:** https://rosinelda-hack.vercel.app

---

## Índice de Flujos

1. [Sitio Promocional Público (Inicio, Menú, Promociones y Contacto)](#1-sitio-promocional-público)
2. [Inicio de Sesión, Seguridad y Control de Roles](#2-inicio-de-sesión-seguridad-y-control-de-roles)
3. [Panel de Gestión (Día / Mes / Año) y Cierre de Caja](#3-panel-de-gestión-y-cierre-de-caja)
4. [Punto de Venta (POS): Venta, Constructor de Helado, Clientes, Club Rosinelda y Cobro](#4-punto-de-venta-pos)
5. [Facturación: Consulta, Impresión 80 mm / A4, XML SRI (Beta) y Anulación](#5-facturación-impresión-xml-sri-beta-y-anulación)
6. [Catálogo: Categorías, Productos, Imágenes y Editor de Recetas](#6-catálogo-de-productos-y-recetas)
7. [Inventario: Alertas de Stock Bajo, Ingresos, Ajustes e Historial](#7-inventario-de-insumos-y-alertas)
8. [Promociones (Creación, Imagen y Vigencia)](#8-promociones)
9. [Gestión de Empleados](#9-gestión-de-empleados)
10. [Bitácora de Auditoría](#10-bitácora-de-auditoría)
11. [Configuración del Local (3 Pestañas)](#11-configuración-del-local)

---

## 1. Sitio Promocional Público

Disponible sin iniciar sesión desde cualquier celular o computador. Todos los datos se leen en tiempo real desde la base de datos.

### 1.1 Portada (`/`)
Muestra el logotipo oficial, la historia de La Rosinelda desde 1988, la micro-animación artesanal, el **Producto del día**, los **Favoritos de La Rosinelda**, las **Promociones vigentes** y el botón directo a **WhatsApp**.

![Sitio Público - Portada](./manual-imagenes/01-sitio-publico.png)

### 1.2 Menú Público (`/menu`)
Lista todos los productos **activos** agrupados por categoría con sus fotos reales, precio base `+ IVA` y valor referencial por unidad con IVA incluido.

![Sitio Público - Menú](./manual-imagenes/02-menu-publico.png)

### 1.3 Promociones Vigentes (`/promociones`) y Contacto (`/contacto`)
- **Promociones:** muestra únicamente ofertas activas dentro de su rango de fechas. Las vencidas se ocultan automáticamente.
- **Contacto:** dirección, horario, teléfono, botón **Escribir por WhatsApp**, enlace **Ver ubicación en mapa** (Google Maps) y accesos a **Instagram** y **Facebook**.

![Sitio Público - Promociones](./manual-imagenes/rosinelda-hack.vercel.app_promociones.png)

![Sitio Público - Contacto](./manual-imagenes/03-promociones-contacto.png)

---

## 2. Inicio de Sesión, Seguridad y Control de Roles

Ingresa haciendo clic en **Panel** o navegando a `/login`:

![Inicio de Sesión](./manual-imagenes/04-login.png)

1. Escribe tu **correo electrónico** y **contraseña** (usa el ícono del ojo para mostrar u ocultar la contraseña).
2. Protección de seguridad: el sistema bloquea temporalmente tras 5 intentos fallidos consecutivos (15 minutos) y registra el evento en la bitácora.
3. **Permisos por rol:**
   - **Administrador:** acceso total a todos los módulos (edición, anulaciones, empleados, auditoría y configuración).
   - **Cajero:** acceso a Resumen (sus ventas), Punto de Venta, Facturas (consulta/impresión), Catálogo (solo lectura) e Inventario (solo lectura).

---

## 3. Panel de Gestión y Cierre de Caja

Ingresa a `/panel` para monitorear el negocio en vivo:

![Panel de Gestión - Dashboard](./manual-imagenes/05-dashboard.png)

### 3.1 Filtro por Día / Mes / Año
Usa los botones **Por día | Por mes | Por año** y el selector de fecha para consultar cualquier periodo en hora Ecuador. Se actualizan automáticamente: **Ventas del periodo**, **Gráfico por forma de pago**, **Top 5 productos más vendidos** y **Ventas por empleado**.

### 3.2 Flujo de Cierre de Caja y Reapertura
1. Pulsa **Cierre de Caja** en la esquina superior derecha.
2. Verifica el **efectivo esperado en gaveta**, vouchers de tarjeta, transferencias y desglose por empleado.
3. Ingresa el **Efectivo físico contado en gaveta (USD)** para ver al instante si la caja está **Cuadrada**, con **Sobrante** o con **Faltante**.
4. Pulsa **Imprimir** para guardar respaldo físico y **Cerrar caja por hoy** para bloquear nuevas ventas hasta el día siguiente (el **Administrador** puede pulsar **Reabrir caja** si lo necesita).

![Cierre de Caja y Arqueo](./manual-imagenes/06-cierre-caja.png)

---

## 4. Punto de Venta (POS)

Ingresa a `/panel/pos`. Pensado para uso táctil en tablet, celular y computador:

![Punto de Venta - Pantalla Principal](./manual-imagenes/07-pos.png)

### 4.1 Armar pedido, Constructor de Helado, Clientes y Cobro
1. **Pedido normal:** filtra por categoría o busca por nombre y toca los productos para agregarlos al carrito.
2. **Constructor de Helado:** pulsa **Armar Helado** para elegir en 3 pasos (**1. Cono/Copa → 2. Sabores → 3. Toppings**) con precio en vivo.
3. **Búsqueda dinámica de cliente y Club Rosinelda:** busca por cédula, RUC o nombre. Si ya compró antes, sus datos se cargan automáticamente y muestra su progreso del **Club Rosinelda**; si es nuevo, el formulario se abre con la cédula precargada.
4. **Cobro (Efectivo, Tarjeta o Transferencia):** al aprobarse el pago, en una sola transacción se registra la venta, se emite la factura secuencial y se descuentan los insumos de la receta.

![POS - Pedido y Flujo 1](./manual-imagenes/rosinelda-hack.vercel.app_panel_pos.png)

![POS - Flujo 2](./manual-imagenes/rosinelda-hack.vercel.app_panel_pos%20(1).png)

![POS - Flujo 3](./manual-imagenes/rosinelda-hack.vercel.app_panel_pos%20(2).png)

![POS - Flujo 4](./manual-imagenes/rosinelda-hack.vercel.app_panel_pos%20(3).png)

![POS - Flujo 5](./manual-imagenes/rosinelda-hack.vercel.app_panel_pos%20(4).png)

![POS - Flujo 6](./manual-imagenes/rosinelda-hack.vercel.app_panel_pos%20(5).png)

![POS - Flujo 7](./manual-imagenes/rosinelda-hack.vercel.app_panel_pos%20(6).png)

---

## 5. Facturación, Impresión, XML SRI (Beta) y Anulación

Ingresa a `/panel/facturas`:

![Listado de Facturas con filtros y paginación](./manual-imagenes/rosinelda-hack.vercel.app_panel_facturas.png)

1. **Búsqueda y filtros:** busca por número (`001-001-...`), cliente o cédula/RUC, filtra por estado (**Emitidas / Anuladas**) y rango de fechas (**Desde / Hasta**), con paginación.
2. **Detalle e impresión (`/panel/facturas/[id]`):** elige formato **Ticket 80 mm** o **Hoja A4**, imprime con logo, código QR y Clave de Acceso de 49 dígitos, o descarga **XML SRI (Beta)**.
3. **Anulación (solo Admin):** ingresa un motivo (mín. 10 caracteres). La factura queda marcada **ANULADA** y el stock exacto se devuelve automáticamente al inventario.

![Detalle de Factura Imprimible](./manual-imagenes/rosinelda-hack.vercel.app_panel_facturas_8.png)

---

## 6. Catálogo de Productos y Recetas

Ingresa a `/panel/catalogo` (Admin edita; Cajero consulta en solo lectura):

![Catálogo de Productos](./manual-imagenes/rosinelda-hack.vercel.app_panel_catalogo.png)

Crea o edita productos, sube fotos reales a Vercel Blob, configura precios sin IVA (reflejados al instante en el POS y `/menu`) y define la **Receta** de insumos que descuenta cada venta.

![Editor de Producto y Receta](./manual-imagenes/rosinelda-hack.vercel.app_panel_catalogo%20(1).png)

---

## 7. Inventario de Insumos y Alertas

Ingresa a `/panel/inventario` (Admin gestiona; Cajero consulta en solo lectura):

![Inventario de Insumos y Alertas](./manual-imagenes/rosinelda-hack.vercel.app_panel_inventario.png)

Registra **Ingresos** de mercadería, aplica **Ajustes** con motivo obligatorio (nunca permite stock negativo) y audita el **Historial de movimientos** filtrable por insumo y tipo.

![Historial de Movimientos de Inventario](./manual-imagenes/rosinelda-hack.vercel.app_panel_inventario%20(1).png)

---

## 8. Promociones

Ingresa a `/panel/promociones` (solo Admin) para crear, editar, subir imagen promocional y activar/desactivar ofertas con fecha de vigencia:

![Listado de Promociones](./manual-imagenes/rosinelda-hack.vercel.app_panel_promociones.png)

![Editor de Promoción](./manual-imagenes/rosinelda-hack.vercel.app_panel_promociones%20(1).png)

---

## 9. Gestión de Empleados

Ingresa a `/panel/usuarios` (solo Admin) para crear cuentas de cajeros o administradores, editar datos o desactivar accesos sin perder historial:

![Gestión de Empleados](./manual-imagenes/rosinelda-hack.vercel.app_panel_usuarios.png)

---

## 10. Bitácora de Auditoría

Ingresa a `/panel/auditoria` (solo Admin) para revisar el registro inmutable de todas las operaciones críticas en hora local de Ecuador, con usuario responsable y descripción legible:

![Bitácora de Auditoría](./manual-imagenes/rosinelda-hack.vercel.app_panel_auditoria.png)

---

## 11. Configuración del Local

Ingresa a `/panel/configuracion` (solo Admin), organizado en **3 pestañas**:

1. **Negocio e IVA:** tarifa de IVA (%), RUC, nombre del local, horario e historia.
2. **Ubicación y Redes:** dirección, enlace de Google Maps, teléfono, WhatsApp, Instagram y Facebook.
3. **Sitio Público y Club:** selector manual del **Producto del día**, configuración del **Club Rosinelda**, foto de portada y subida directa de video promocional.

![Configuración - Pestaña 1: Negocio e IVA](./manual-imagenes/rosinelda-hack.vercel.app_panel_configuracion.png)

![Configuración - Pestaña 2: Ubicación y Redes](./manual-imagenes/rosinelda-hack.vercel.app_panel_configuracion%20(1).png)

![Configuración - Pestaña 3: Sitio Público y Club](./manual-imagenes/rosinelda-hack.vercel.app_panel_configuracion%20(2).png)
