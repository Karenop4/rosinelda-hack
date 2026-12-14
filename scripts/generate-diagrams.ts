import path from 'node:path';
import sharp from 'sharp';

const DOCS_DIR = path.resolve(__dirname, '../docs');

const dbSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1680" height="1000" viewBox="0 0 1680 1000">
  <rect width="1680" height="1000" fill="#FFFFFF" />
  <style>
    .title { font: 700 28px 'DejaVu Sans', Arial, sans-serif; fill: #61340E; }
    .subtitle { font: 400 15px 'DejaVu Sans', Arial, sans-serif; fill: #875C38; }
    .group { font: 700 13px 'DejaVu Sans', Arial, sans-serif; fill: #BB1F34; letter-spacing: 1px; }
    .box { fill: #FFFFFF; stroke: #61340E; stroke-width: 2; rx: 12; }
    .box-core { fill: #FFF8EE; stroke: #BB1F34; stroke-width: 2.5; rx: 12; }
    .box-aux { fill: #F7F1E6; stroke: #875C38; stroke-width: 1.8; rx: 12; }
    .tname { font: 700 16px 'DejaVu Sans', Arial, sans-serif; fill: #61340E; text-anchor: middle; }
    .tsub { font: 400 11.5px 'DejaVu Sans', Arial, sans-serif; fill: #875C38; text-anchor: middle; }
    .edge { stroke: #875C38; stroke-width: 2; fill: none; marker-end: url(#arrow); }
    .edge-main { stroke: #BB1F34; stroke-width: 2.4; fill: none; marker-end: url(#arrow-red); }
    .elabel { font: 600 11px 'DejaVu Sans', Arial, sans-serif; fill: #61340E; text-anchor: middle; }
  </style>
  <defs>
    <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#875C38" />
    </marker>
    <marker id="arrow-red" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#BB1F34" />
    </marker>
  </defs>

  <!-- Header -->
  <text x="50" y="52" class="title">Mapa de Base de Datos · La Rosinelda (Turso / SQLite)</text>
  <text x="50" y="78" class="subtitle">16 tablas relacionales · Dinero en centavos enteros · Transacciones ACID · Movimientos y auditoría inmutables</text>
  <line x1="50" y1="96" x2="1630" y2="96" stroke="#D9C090" stroke-width="2" />

  <!-- ========== CONEXIONES ORTOGONALES (0 CRUCES) ========== -->
  <!-- Fila 1 horizontal: promociones <- productos <- categorias -->
  <path d="M 270 185 L 340 185" class="edge" />
  <text x="305" y="175" class="elabel">1:N</text>

  <!-- productos -> promociones (hacia abajo izq en col 1) -->
  <path d="M 380 225 L 380 265 L 160 265 L 160 315" class="edge" />
  <text x="270" y="257" class="elabel">aplica a</text>

  <!-- productos -> recetas (vertical limpia col 2) -->
  <path d="M 450 225 L 450 315" class="edge" />
  <text x="488" y="274" class="elabel">receta</text>

  <!-- recetas -> insumos (vertical limpia col 2) -->
  <path d="M 450 395 L 450 485" class="edge" />
  <text x="490" y="444" class="elabel">insumo</text>

  <!-- insumos -> movimientos_inventario (vertical limpia col 2) -->
  <path d="M 450 565 L 450 655" class="edge" />
  <text x="492" y="614" class="elabel">kardex</text>

  <!-- productos -> venta_detalle (horizontal limpia fila 1) -->
  <path d="M 560 185 L 660 185" class="edge" />
  <text x="610" y="175" class="elabel">vendido</text>

  <!-- venta_detalle <- ventas (vertical limpia col 3) -->
  <path d="M 770 315 L 770 225" class="edge-main" />
  <text x="808" y="274" class="elabel">1:N líneas</text>

  <!-- ventas -> intentos_pago (horizontal limpia fila 2 hacia col 4) -->
  <path d="M 880 355 L 990 355" class="edge-main" />
  <text x="935" y="345" class="elabel">pagos</text>

  <!-- clientes -> ventas (vertical limpia col 3 desde arriba? No, clientes en col 4 fila 1 -> ventas en col 3 fila 2 por pasillo) -->
  <path d="M 990 185 L 935 185 L 935 335 L 880 335" class="edge" />
  <text x="935" y="255" class="elabel">compra</text>

  <!-- ventas -> facturas (vertical limpia col 3) -->
  <path d="M 770 400 L 770 485" class="edge-main" />
  <text x="812" y="446" class="elabel">1:1 genera</text>

  <!-- secuencias -> facturas (horizontal limpia fila 3 desde col 4) -->
  <path d="M 990 525 L 880 525" class="edge" />
  <text x="935" y="515" class="elabel">numera</text>

  <!-- facturas -> movimientos_inventario (pasillo inferior fila 4, sin cruzar nada) -->
  <path d="M 770 565 L 770 695 L 565 695" class="edge-main" />
  <text x="670" y="685" class="elabel">descuento / devolución stock</text>

  <!-- usuarios -> ventas (pasillo limpio desde col 5 fila 2 hasta col 3) -->
  <path d="M 1340 225 L 1340 275 L 830 275 L 830 315" class="edge" />
  <text x="1150" y="267" class="elabel">registra ventas / facturas / movimientos</text>

  <!-- usuarios -> audit_log (vertical limpia col 5) -->
  <path d="M 1450 225 L 1450 315" class="edge" />
  <text x="1488" y="274" class="elabel">audita</text>

  <!-- ========== CAJAS (CUADRÍCULA LIMPIA 5 COLUMNAS) ========== -->
  <!-- COL 1 -->
  <rect x="50" y="145" width="220" height="80" class="box" />
  <text x="160" y="179" class="tname">categorias</text>
  <text x="160" y="201" class="tsub">Sabores, Conos, Copas, Bebidas</text>

  <rect x="50" y="315" width="220" height="80" class="box" />
  <text x="160" y="349" class="tname">promociones</text>
  <text x="160" y="371" class="tsub">Ofertas vigentes por fecha</text>

  <!-- COL 2 (Catálogo -> Inventario) -->
  <rect x="340" y="145" width="220" height="80" class="box" />
  <text x="450" y="179" class="tname">productos</text>
  <text x="450" y="201" class="tsub">Precio (centavos), Blob, activo</text>

  <rect x="340" y="315" width="220" height="80" class="box" />
  <text x="450" y="349" class="tname">recetas</text>
  <text x="450" y="371" class="tsub">Consumo por producto</text>

  <rect x="340" y="485" width="220" height="80" class="box" />
  <text x="450" y="519" class="tname">insumos</text>
  <text x="450" y="541" class="tsub">g / ml / unidad · CHECK >= 0</text>

  <rect x="340" y="655" width="225" height="80" class="box-core" />
  <text x="452" y="689" class="tname">movimientos_inventario</text>
  <text x="452" y="711" class="tsub">Inmutable: ingreso / salida / ajuste</text>

  <!-- COL 3 (Núcleo transaccional) -->
  <rect x="660" y="145" width="220" height="80" class="box" />
  <text x="770" y="179" class="tname">venta_detalle</text>
  <text x="770" y="201" class="tsub">Copia histórica de precio</text>

  <rect x="660" y="315" width="220" height="85" class="box-core" />
  <text x="770" y="351" class="tname">ventas</text>
  <text x="770" y="373" class="tsub">checkout_id único · totales · IVA</text>

  <rect x="660" y="485" width="220" height="80" class="box-core" />
  <text x="770" y="519" class="tname">facturas</text>
  <text x="770" y="541" class="tsub">001-001-000000NNN · anulación</text>

  <!-- COL 4 (Soporte de ventas) -->
  <rect x="990" y="145" width="220" height="80" class="box" />
  <text x="1100" y="179" class="tname">clientes</text>
  <text x="1100" y="201" class="tsub">Consumidor final, Cédula o RUC</text>

  <rect x="990" y="315" width="220" height="80" class="box-core" />
  <text x="1100" y="349" class="tname">intentos_pago</text>
  <text x="1100" y="371" class="tsub">Aprobados y rechazados</text>

  <rect x="990" y="485" width="220" height="80" class="box-aux" />
  <text x="1100" y="519" class="tname">secuencias</text>
  <text x="1100" y="541" class="tsub">Contador atómico de facturas</text>

  <!-- COL 5 (Seguridad y Config) -->
  <rect x="1340" y="145" width="220" height="80" class="box" />
  <text x="1450" y="179" class="tname">usuarios</text>
  <text x="1450" y="201" class="tsub">Admin y Cajero · bcrypt</text>

  <rect x="1340" y="315" width="220" height="80" class="box-core" />
  <text x="1450" y="349" class="tname">audit_log</text>
  <text x="1450" y="371" class="tsub">Bitácora inmutable de acciones</text>

  <rect x="1340" y="485" width="220" height="80" class="box-aux" />
  <text x="1450" y="519" class="tname">login_attempts</text>
  <text x="1450" y="541" class="tsub">Rate-limit por IP y correo</text>

  <rect x="1340" y="655" width="220" height="80" class="box-aux" />
  <text x="1450" y="689" class="tname">configuracion</text>
  <text x="1450" y="711" class="tsub">IVA, local, Club, cierre de caja</text>

  <!-- Leyenda inferior -->
  <rect x="50" y="830" width="1580" height="110" rx="14" fill="#F7F1E6" stroke="#D9C090" stroke-width="1.5" />
  <text x="80" y="864" class="group">GARANTÍAS DE INTEGRIDAD EN TURSO</text>
  <text x="80" y="892" class="subtitle">• Transacción atómica ACID en checkout: descuenta stock (stock_actual &gt;= cantidad), crea venta, detalle, factura, pago y movimientos o revierte todo.</text>
  <text x="80" y="916" class="subtitle">• Dinero en centavos enteros (INTEGER) · Pagos rechazados nunca crean venta · Anulación devuelve exactamente el stock original sin borrar registros.</text>
</svg>`;

const archSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900">
  <rect width="1600" height="900" fill="#FFFFFF" />
  <style>
    .title { font: 700 28px 'DejaVu Sans', Arial, sans-serif; fill: #61340E; }
    .subtitle { font: 400 15px 'DejaVu Sans', Arial, sans-serif; fill: #875C38; }
    .layer-title { font: 700 13px 'DejaVu Sans', Arial, sans-serif; fill: #BB1F34; letter-spacing: 1px; }
    .card { fill: #FFFFFF; stroke: #61340E; stroke-width: 2; rx: 14; }
    .card-accent { fill: #FFF8EE; stroke: #BB1F34; stroke-width: 2.5; rx: 14; }
    .card-cloud { fill: #EEF8FC; stroke: #7DCBE3; stroke-width: 2.5; rx: 14; }
    .h { font: 700 17px 'DejaVu Sans', Arial, sans-serif; fill: #61340E; text-anchor: middle; }
    .p { font: 400 12.5px 'DejaVu Sans', Arial, sans-serif; fill: #875C38; text-anchor: middle; }
    .arrow { stroke: #61340E; stroke-width: 2.5; fill: none; marker-end: url(#arr); }
    .arrow-red { stroke: #BB1F34; stroke-width: 2.5; fill: none; marker-end: url(#arr-r); }
    .lbl { font: 700 11.5px 'DejaVu Sans', Arial, sans-serif; fill: #61340E; text-anchor: middle; }
  </style>
  <defs>
    <marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#61340E" />
    </marker>
    <marker id="arr-r" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#BB1F34" />
    </marker>
  </defs>

  <text x="50" y="54" class="title">Arquitectura del Sistema · La Rosinelda (VibeThon 2026)</text>
  <text x="50" y="80" class="subtitle">Un solo proyecto full-stack en Next.js 16 desplegado en Vercel, sin APIs externas, con Turso y Vercel Blob</text>
  <line x1="50" y1="98" x2="1550" y2="98" stroke="#D9C090" stroke-width="2" />

  <!-- COLUMNA 1: CLIENTES -->
  <rect x="50" y="130" width="290" height="680" rx="18" fill="#F7F1E6" stroke="#D9C090" stroke-width="2" />
  <text x="74" y="164" class="layer-title">1. CLIENTES (RESPONSIVO)</text>

  <rect x="75" y="195" width="240" height="140" class="card" />
  <text x="195" y="235" class="h">Cliente Público</text>
  <text x="195" y="262" class="p">Celular y Computador</text>
  <text x="195" y="284" class="p">Inicio · Menú · Promociones</text>
  <text x="195" y="306" class="p">Contacto · WhatsApp</text>

  <rect x="75" y="375" width="240" height="160" class="card" />
  <text x="195" y="415" class="h">Cajero (POS)</text>
  <text x="195" y="442" class="p">Tablet / Celular / PC</text>
  <text x="195" y="464" class="p">Ventas · Constructor Helado</text>
  <text x="195" y="486" class="p">Facturas · Club Rosinelda</text>
  <text x="195" y="508" class="p">Catálogo/Stock (solo lectura)</text>

  <rect x="75" y="575" width="240" height="160" class="card-accent" />
  <text x="195" y="615" class="h">Administrador</text>
  <text x="195" y="642" class="p">Control Total del Negocio</text>
  <text x="195" y="664" class="p">Dashboard · Cierre de Caja</text>
  <text x="195" y="686" class="p">Catálogo · Recetas · Stock</text>
  <text x="195" y="708" class="p">Empleados · Auditoría · Config</text>

  <!-- COLUMNA 2: VERCEL / NEXT.JS -->
  <rect x="420" y="130" width="660" height="680" rx="18" fill="#FFFDF9" stroke="#BB1F34" stroke-width="2.5" />
  <text x="446" y="164" class="layer-title">2. VERCEL · NEXT.JS 16 (APP ROUTER + ROUTE HANDLERS)</text>

  <rect x="455" y="195" width="590" height="90" class="card" />
  <text x="750" y="232" class="h">Proxy / Middleware + Auth JWT (jose + bcryptjs)</text>
  <text x="750" y="258" class="p">Cookie httpOnly · Protección /panel/* · Guards requireUser() / requireRole('admin') · Rate-limit</text>

  <rect x="455" y="315" width="280" height="170" class="card" />
  <text x="595" y="352" class="h">Frontend React 19</text>
  <text x="595" y="378" class="p">Tailwind CSS v4 (7 HEX oficiales)</text>
  <text x="595" y="400" class="p">SSR dinámico (/, /menu, /promos)</text>
  <text x="595" y="422" class="p">POS Táctil + Recharts + QR</text>
  <text x="595" y="444" class="p">Micro-animación Vibe Pack</text>

  <rect x="765" y="315" width="280" height="170" class="card-accent" />
  <text x="905" y="352" class="h">API REST (/api/**)</text>
  <text x="905" y="378" class="p">Validación estricta con Zod</text>
  <text x="905" y="400" class="p">/api/ventas/checkout (ACID)</text>
  <text x="905" y="422" class="p">/api/facturas/[id]/xml (Beta SRI)</text>
  <text x="905" y="444" class="p">/api/media (Proxy anti-SSRF)</text>

  <rect x="455" y="520" width="590" height="120" class="card" />
  <text x="750" y="556" class="h">Capa de Servicios y Reglas de Negocio (src/server/)</text>
  <text x="750" y="582" class="p">money.ts (centavos enteros, redondeo mitad arriba) · pagos.service.ts (simulador)</text>
  <text x="750" y="604" class="p">ventas.service.ts (idempotencia + stock) · facturas.service.ts (anulación) · auditoria.service.ts</text>

  <rect x="455" y="670" width="590" height="105" class="card" />
  <text x="750" y="706" class="h">ORM &amp; Calidad: Drizzle ORM + Vitest (20 pruebas)</text>
  <text x="750" y="732" class="p">Migraciones versionadas · Seed idempotente · 0 vulnerabilidades (pnpm audit)</text>

  <!-- COLUMNA 3: PERSISTENCIA CLOUD -->
  <rect x="1160" y="130" width="390" height="680" rx="18" fill="#F7F1E6" stroke="#D9C090" stroke-width="2" />
  <text x="1186" y="164" class="layer-title">3. DATOS Y ALMACENAMIENTO</text>

  <rect x="1190" y="215" width="330" height="230" class="card-cloud" />
  <text x="1355" y="260" class="h">Turso (libSQL / SQLite)</text>
  <text x="1355" y="290" class="p">16 tablas relacionales</text>
  <text x="1355" y="314" class="p">Transacciones ACID de venta</text>
  <text x="1355" y="338" class="p">CHECK (stock_actual &gt;= 0)</text>
  <text x="1355" y="362" class="p">Secuencias atómicas de factura</text>
  <text x="1355" y="386" class="p">Bitácora inmutable audit_log</text>

  <rect x="1190" y="495" width="330" height="230" class="card-cloud" />
  <text x="1355" y="540" class="h">Vercel Blob (Store Privado)</text>
  <text x="1355" y="570" class="p">Fotos reales de catálogo (WebP)</text>
  <text x="1355" y="594" class="p">Artes promocionales y portada</text>
  <text x="1355" y="618" class="p">Video promocional MP4</text>
  <text x="1355" y="642" class="p">Servido vía /api/media con</text>
  <text x="1355" y="666" class="p">caché inmutable en Edge CDN</text>

  <!-- FLECHAS ENTRE COLUMNAS -->
  <path d="M 340 265 L 420 265" class="arrow" />
  <path d="M 340 455 L 420 455" class="arrow-red" />
  <path d="M 340 655 L 420 655" class="arrow-red" />
  <text x="380" y="444" class="lbl">HTTPS</text>

  <path d="M 1080 330 L 1190 330" class="arrow-red" />
  <text x="1135" y="318" class="lbl">SQL/TLS</text>

  <path d="M 1080 610 L 1190 610" class="arrow" />
  <text x="1135" y="598" class="lbl">Blob SDK</text>
</svg>`;

async function main() {
  const dbOut = path.join(DOCS_DIR, 'diagrama-base-de-datos.png');
  const archOut = path.join(DOCS_DIR, 'diagrama-arquitectura.png');

  await sharp(Buffer.from(dbSvg))
    .flatten({ background: '#FFFFFF' })
    .png({ compressionLevel: 9 })
    .toFile(dbOut);

  await sharp(Buffer.from(archSvg))
    .flatten({ background: '#FFFFFF' })
    .png({ compressionLevel: 9 })
    .toFile(archOut);

  console.log('✅ Diagramas PNG generados con fondo blanco:');
  console.log(' -', dbOut);
  console.log(' -', archOut);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
