import fs from 'node:fs';
import path from 'node:path';
import PDFDocument from 'pdfkit';
import sharp from 'sharp';

const COLORS = {
  marron: '#61340E',
  marronClaro: '#875C38',
  beige: '#D9C090',
  beigeSuave: '#F7F1E6',
  rojo: '#BB1F34',
  amarillo: '#FBD356',
  celeste: '#7DCBE3',
  blanco: '#FFFFFF',
};

const IMG_DIR = path.resolve(__dirname, '../docs/manual-imagenes');
const LOGO_SVG = path.resolve(__dirname, '../public/vibe/logo.svg');
const OUTPUT_PDF = path.resolve(__dirname, '../docs/Manual_de_Usuario_La_Rosinelda.pdf');

interface SectionDef {
  number: string;
  title: string;
  description: string;
  bullets: string[];
  images: Array<{ file: string; caption: string }>;
}

const SECTIONS: SectionDef[] = [
  {
    number: '01',
    title: 'Sitio Promocional Público',
    description:
      'Disponible sin iniciar sesión desde cualquier celular o computador. Todo el contenido se alimenta en tiempo real desde Turso y Vercel Blob.',
    bullets: [
      'Portada (/): historia de La Rosinelda desde 1988, Producto del día, favoritos, promociones vigentes y botón directo a WhatsApp.',
      'Menú (/menu): productos activos por categoría con fotos reales WebP, precio base + IVA y valor referencial.',
      'Promociones (/promociones) y Contacto (/contacto): ofertas vigentes, dirección, horario, Google Maps e Instagram/Facebook.',
    ],
    images: [
      { file: '01-sitio-publico.png', caption: 'Portada pública de La Rosinelda (/)' },
      { file: '02-menu-publico.png', caption: 'Catálogo público por categorías (/menu)' },
      { file: 'rosinelda-hack.vercel.app_promociones.png', caption: 'Promociones vigentes (/promociones)' },
      { file: '03-promociones-contacto.png', caption: 'Página de Contacto, WhatsApp y redes (/contacto)' },
    ],
  },
  {
    number: '02',
    title: 'Inicio de Sesión, Seguridad y Roles',
    description:
      'Acceso exclusivo para el personal (/login). No existe registro público; las cuentas las administra el dueño.',
    bullets: [
      'Botón de ojo para mostrar u ocultar la contraseña.',
      'Rate-limit en base de datos: bloqueo temporal tras 5 intentos fallidos y registro en auditoría.',
      'Dos roles validados en servidor: Administrador (control total) y Cajero (POS, facturas y consulta en solo lectura).',
    ],
    images: [{ file: '04-login.png', caption: 'Pantalla de inicio de sesión (/login)' }],
  },
  {
    number: '03',
    title: 'Panel de Gestión (Día / Mes / Año) y Cierre de Caja',
    description:
      'Monitoreo operativo en tiempo real (/panel) en hora Ecuador, con arqueo físico de efectivo y bloqueo de caja.',
    bullets: [
      'Filtro por Día, Mes o Año con total vendido, gráfico por forma de pago, Top 5 productos y ventas por empleado.',
      'Cierre de Caja: compara efectivo esperado contra efectivo físico contado (Cuadrado / Sobrante / Faltante) e imprime respaldo.',
      'Al cerrar caja se bloquean nuevas ventas hasta mañana; el Administrador puede reabrirla si es necesario.',
    ],
    images: [
      { file: '05-dashboard.png', caption: 'Panel de Gestión con filtro Día/Mes/Año y métricas (/panel)' },
      { file: '06-cierre-caja.png', caption: 'Modal de Cierre de Caja y arqueo de efectivo' },
    ],
  },
  {
    number: '04',
    title: 'Punto de Venta (POS), Constructor de Helado y Club Rosinelda',
    description:
      'Terminal táctil (/panel/pos) con cálculo exacto en centavos enteros, búsqueda dinámica de clientes y cobro atómico.',
    bullets: [
      'Constructor de Helado paso a paso (Cono/Copa → Sabores → Toppings) con precio en vivo.',
      'Búsqueda dinámica de clientes por cédula/RUC/nombre; si una cédula nueva no existe, abre el formulario precargado.',
      'Club Rosinelda: muestra compras acumuladas del cliente y aplica el premio configurado en 1 clic.',
      'Cobro en Efectivo (vuelto en vivo), Tarjeta o Transferencia en una sola transacción ACID con descuento de stock.',
    ],
    images: [
      { file: '07-pos.png', caption: 'Punto de Venta principal (/panel/pos)' },
      { file: 'rosinelda-hack.vercel.app_panel_pos (1).png', caption: 'POS — Constructor de Helado / armado de pedido' },
      { file: 'rosinelda-hack.vercel.app_panel_pos (2).png', caption: 'POS — Selección de cliente y Club Rosinelda' },
      { file: 'rosinelda-hack.vercel.app_panel_pos (4).png', caption: 'POS — Diálogo de cobro y cálculo de vuelto' },
      { file: 'rosinelda-hack.vercel.app_panel_pos (6).png', caption: 'POS — Confirmación de venta y factura emitida' },
    ],
  },
  {
    number: '05',
    title: 'Facturación, Impresión 80 mm / A4, XML SRI (Beta) y Anulación',
    description:
      'Consulta histórica de comprobantes (/panel/facturas) con filtros por nombre, estado, fechas y paginación.',
    bullets: [
      'Impresión en Ticket 80 mm o Hoja A4 con logotipo, detalle, IVA, código QR y Clave de Acceso de 49 dígitos.',
      'Descarga de XML SRI v2.1.0 (Beta · Ambiente Pruebas / simulado).',
      'Anulación exclusiva para Administrador con motivo: marca ANULADA y devuelve el stock exacto al inventario.',
    ],
    images: [
      { file: 'rosinelda-hack.vercel.app_panel_facturas.png', caption: 'Listado de facturas con filtros y paginación (/panel/facturas)' },
      { file: 'rosinelda-hack.vercel.app_panel_facturas_8.png', caption: 'Detalle imprimible con QR, Clave SRI y botón XML' },
    ],
  },
  {
    number: '06',
    title: 'Catálogo de Productos y Editor de Recetas',
    description:
      'Administración del menú (/panel/catalogo) con subida de fotos a Vercel Blob y recetas obligatorias.',
    bullets: [
      'Crea categorías y productos, edita precios con efecto inmediato en POS y /menu.',
      'Editor de Receta integrado para descontar automáticamente los insumos en cada venta.',
    ],
    images: [
      { file: 'rosinelda-hack.vercel.app_panel_catalogo.png', caption: 'Catálogo de productos paginado (/panel/catalogo)' },
      { file: 'rosinelda-hack.vercel.app_panel_catalogo (1).png', caption: 'Editor de producto, imagen y receta de insumos' },
    ],
  },
  {
    number: '07',
    title: 'Inventario de Insumos, Alertas e Historial',
    description:
      'Control de materia prima (/panel/inventario) en unidades enteras (g, ml, unidad) con historial inmutable.',
    bullets: [
      'Alertas en rojo cuando stock actual <= stock mínimo, con sugerencia automática de reposición.',
      'Ingresos de mercadería, ajustes con motivo obligatorio e historial filtrable por insumo y tipo.',
    ],
    images: [
      { file: 'rosinelda-hack.vercel.app_panel_inventario.png', caption: 'Inventario de insumos y alertas de stock bajo' },
      { file: 'rosinelda-hack.vercel.app_panel_inventario (1).png', caption: 'Historial inmutable de movimientos' },
    ],
  },
  {
    number: '08',
    title: 'Promociones y Gestión de Empleados',
    description:
      'Administración de campañas promocionales (/panel/promociones) y cuentas de personal (/panel/usuarios).',
    bullets: [
      'Promociones con imagen, vigencia automática y activación en 1 clic.',
      'Creación y control de roles de cajeros y administradores sin registro público.',
    ],
    images: [
      { file: 'rosinelda-hack.vercel.app_panel_promociones.png', caption: 'Gestión de promociones (/panel/promociones)' },
      { file: 'rosinelda-hack.vercel.app_panel_usuarios.png', caption: 'Gestión de empleados y roles (/panel/usuarios)' },
    ],
  },
  {
    number: '09',
    title: 'Bitácora de Auditoría y Configuración del Local',
    description:
      'Trazabilidad total (/panel/auditoria) y personalización completa en 3 pestañas (/panel/configuracion).',
    bullets: [
      'Bitácora inmutable en hora Ecuador con usuario, módulo, acción y descripción legible en español.',
      'Configuración por pestañas: Negocio e IVA, Ubicación y Redes (Maps, WhatsApp, IG, FB), Sitio Público y Club Rosinelda.',
    ],
    images: [
      { file: 'rosinelda-hack.vercel.app_panel_auditoria.png', caption: 'Bitácora de auditoría (/panel/auditoria)' },
      { file: 'rosinelda-hack.vercel.app_panel_configuracion.png', caption: 'Configuración — Pestaña 1: Negocio e IVA' },
      { file: 'rosinelda-hack.vercel.app_panel_configuracion (1).png', caption: 'Configuración — Pestaña 2: Ubicación y Redes' },
      { file: 'rosinelda-hack.vercel.app_panel_configuracion (2).png', caption: 'Configuración — Pestaña 3: Sitio Público y Club' },
    ],
  },
];

/**
 * Recorta automáticamente capturas full-page demasiado altas (ratio > 0.78)
 * para mostrar la parte principal nítida sin encoger la imagen en el PDF.
 */
async function prepareImage(filePath: string): Promise<{ buf: Buffer; width: number; height: number }> {
  const meta = await sharp(filePath).metadata();
  const origW = meta.width ?? 1280;
  const origH = meta.height ?? 800;

  let pipeline = sharp(filePath).rotate();
  const maxCropH = Math.round(origW * 0.75);
  if (origH > maxCropH * 1.15) {
    pipeline = pipeline.extract({ left: 0, top: 0, width: origW, height: maxCropH });
  }

  const buf = await pipeline
    .resize({ width: 1000, withoutEnlargement: true })
    .jpeg({ quality: 84 })
    .toBuffer();

  const outMeta = await sharp(buf).metadata();
  return {
    buf,
    width: outMeta.width ?? 1000,
    height: outMeta.height ?? 650,
  };
}

async function generatePdf() {
  console.log('📘 Generando PDF profesional de Presentación y Manual de Usuario...');

  const logoPng = await sharp(LOGO_SVG).resize({ height: 220 }).png().toBuffer();

  const doc = new PDFDocument({
    size: 'A4',
    margins: { top: 48, bottom: 48, left: 46, right: 46 },
    bufferPages: true,
    info: {
      Title: 'Presentación y Manual de Usuario · La Rosinelda',
      Author: 'La Rosinelda · VibeThon 2026',
    },
  });

  const outStream = fs.createWriteStream(OUTPUT_PDF);
  doc.pipe(outStream);

  const pageWidth = doc.page.width;
  const pageHeight = doc.page.height;
  const contentWidth = pageWidth - 92;

  // ========== PÁGINA 1: PORTADA ==========
  doc.rect(0, 0, pageWidth, pageHeight).fill(COLORS.beigeSuave);
  doc.rect(0, 0, pageWidth, 16).fill(COLORS.marron);
  doc.rect(0, 16, pageWidth / 3, 6).fill(COLORS.rojo);
  doc.rect(pageWidth / 3, 16, pageWidth / 3, 6).fill(COLORS.amarillo);
  doc.rect((pageWidth / 3) * 2, 16, pageWidth / 3, 6).fill(COLORS.celeste);

  const boxW = 186;
  const boxH = 186;
  const boxX = (pageWidth - boxW) / 2;
  doc.roundedRect(boxX, 92, boxW, boxH, 24).fill(COLORS.beige);
  doc.image(logoPng, boxX + 18, 106, { fit: [150, 158], align: 'center', valign: 'center' });

  doc
    .fillColor(COLORS.rojo)
    .font('Helvetica-Bold')
    .fontSize(11)
    .text('IBARRA · IMBABURA · TRADICIÓN DESDE 1988', 46, 305, {
      align: 'center',
      width: contentWidth,
    });

  doc
    .fillColor(COLORS.marron)
    .font('Helvetica-Bold')
    .fontSize(30)
    .text('Plataforma La Rosinelda', 46, 330, { align: 'center', width: contentWidth });

  doc
    .fillColor(COLORS.marronClaro)
    .font('Helvetica')
    .fontSize(13)
    .text('Presentación del Sistema y Manual de Usuario', 46, 372, {
      align: 'center',
      width: contentWidth,
    });

  doc.roundedRect(68, 435, pageWidth - 136, 130, 14).fill(COLORS.blanco).stroke(COLORS.beige);
  doc
    .fillColor(COLORS.marron)
    .font('Helvetica-Bold')
    .fontSize(11)
    .text('Resumen Ejecutivo', 88, 452);
  doc
    .fillColor(COLORS.marronClaro)
    .font('Helvetica')
    .fontSize(9.8)
    .text(
      'Aplicación web responsiva que une en un solo proyecto el sitio promocional público y el sistema integral de gestión (POS, facturación, inventario por recetas, control de roles y auditoría) para La Rosinelda.',
      88,
      472,
      { width: pageWidth - 176 },
    )
    .text('URL de producción: https://rosinelda-hack.vercel.app', 88, 524)
    .text('Stack: Next.js 16 · TypeScript · Drizzle ORM · Turso · Vercel Blob', 88, 540);

  doc.rect(0, pageHeight - 42, pageWidth, 42).fill(COLORS.marron);
  doc
    .fillColor(COLORS.blanco)
    .font('Helvetica')
    .fontSize(9.5)
    .text('La Rosinelda · Heladería, Frutería y Cafetería · VibeThon 2026', 46, pageHeight - 26, {
      align: 'center',
      width: contentWidth,
      lineBreak: false,
    });

  // ========== PÁGINA 2: PRESENTACIÓN, FUNCIONALIDADES Y EXTRAS ==========
  doc.addPage();
  doc
    .fillColor(COLORS.rojo)
    .font('Helvetica-Bold')
    .fontSize(10)
    .text('VISIÓN GENERAL DE LA APLICACIÓN', 46, 48);
  doc
    .fillColor(COLORS.marron)
    .font('Helvetica-Bold')
    .fontSize(20)
    .text('Funcionalidades Principales y Valor Agregado', 46, 64);
  doc.moveTo(46, 94).lineTo(pageWidth - 46, 94).lineWidth(1.5).stroke(COLORS.beige);

  // Bloque 1: 8 Módulos
  doc.roundedRect(46, 108, contentWidth, 200, 12).fill(COLORS.beigeSuave).stroke(COLORS.beige);
  doc
    .fillColor(COLORS.marron)
    .font('Helvetica-Bold')
    .fontSize(12)
    .text('Los 8 Módulos Operativos (100 % contra Turso)', 62, 122);

  const coreModules = [
    '1. Catálogo: sabores, conos, copas, toppings, bebidas y cafetería con fotos WebP y recetas.',
    '2. Punto de Venta (POS): pedidos táctiles, descuentos y cálculo exacto en centavos enteros.',
    '3. Pago simulado: efectivo con vuelto, tarjeta con validación y transferencia con referencia.',
    '4. Facturación: secuencial único, consumidor final o cliente, impresión 80 mm/A4 y anulación.',
    '5. Inventario por recetas: descuento automático atómico, alertas de stock bajo e historial.',
    '6. Panel de gestión: métricas en tiempo real por Día/Mes/Año, gráficos y ventas por empleado.',
    '7. Control de roles: Administrador y Cajero validados tanto en interfaz como en API (403).',
    '8. Sitio promocional público: inicio, menú, promociones vigentes y contacto sin login.',
  ];
  let cy = 144;
  for (const m of coreModules) {
    doc.fillColor(COLORS.marronClaro).font('Helvetica').fontSize(9.5).text(m, 62, cy, { width: contentWidth - 32 });
    cy += 19;
  }

  // Bloque 2: Extras e Innovación
  doc.roundedRect(46, 326, contentWidth, 250, 12).fill(COLORS.blanco).stroke(COLORS.rojo);
  doc
    .fillColor(COLORS.rojo)
    .font('Helvetica-Bold')
    .fontSize(12)
    .text('Funcionalidades Extra e Innovación Implementadas', 62, 340);

  const extras = [
    '• Constructor de Helado paso a paso: guía interactiva (Cono/Copa → Sabores → Toppings) con precio en vivo.',
    '• Club Rosinelda (Programa de Recompensas): configurable por el dueño (meta de compras y descuento premio).',
    '• Cierre de Caja / Arqueo de Turno: cuadre de efectivo físico en gaveta con bloqueo y reapertura para Admin.',
    '• Beta Facturación Electrónica SRI (offline): Clave de Acceso oficial de 49 dígitos (Módulo 11) + XML v2.1.0.',
    '• Búsqueda dinámica de clientes: autocompleta clientes previos por cédula/RUC o abre registro precargado.',
    '• Bitácora de Auditoría inmutable: registra quién, cuándo y qué cambió en lenguaje claro para el dueño.',
    '• Seguridad y Calidad: proxy /api/media blindado contra SSRF, rate-limit de login, 0 vulnerabilidades y 20 tests.',
    '• Optimización de medios: fotos reales comprimidas a WebP (~25 KB) con caché inmutable en Vercel Edge CDN.',
    '• Configuración en 3 pestañas: IVA, redes sociales, Google Maps, Producto del día, portada y video sin tocar código.',
  ];
  let ey = 364;
  for (const ex of extras) {
    doc.fillColor(COLORS.marron).font('Helvetica').fontSize(9.3).text(ex, 62, ey, { width: contentWidth - 32 });
    ey = doc.y + 4;
  }

  // ========== CAPÍTULOS DEL MANUAL ==========
  for (const sec of SECTIONS) {
    doc.addPage();

    doc.roundedRect(46, 46, 38, 26, 6).fill(COLORS.rojo);
    doc
      .fillColor(COLORS.blanco)
      .font('Helvetica-Bold')
      .fontSize(12)
      .text(sec.number, 46, 53, { width: 38, align: 'center', lineBreak: false });

    doc
      .fillColor(COLORS.marron)
      .font('Helvetica-Bold')
      .fontSize(16)
      .text(sec.title, 94, 51, { width: contentWidth - 48 });

    doc.moveTo(46, 80).lineTo(pageWidth - 46, 80).lineWidth(1.2).stroke(COLORS.beige);

    doc
      .fillColor(COLORS.marronClaro)
      .font('Helvetica')
      .fontSize(9.8)
      .text(sec.description, 46, 88, { width: contentWidth });

    let y = doc.y + 6;
    for (const b of sec.bullets) {
      doc
        .fillColor(COLORS.marron)
        .font('Helvetica')
        .fontSize(9.2)
        .text(`•  ${b}`, 52, y, { width: contentWidth - 10 });
      y = doc.y + 3;
    }

    y += 10;

    for (const imgDef of sec.images) {
      const fullPath = path.join(IMG_DIR, imgDef.file);
      if (!fs.existsSync(fullPath)) continue;

      const prepared = await prepareImage(fullPath);
      const maxImgW = contentWidth - 10;
      const maxImgH = 265;
      const scale = Math.min(maxImgW / prepared.width, maxImgH / prepared.height, 1);
      const drawW = prepared.width * scale;
      const drawH = prepared.height * scale;

      if (y + drawH + 34 > pageHeight - 54) {
        doc.addPage();
        y = 50;
      }

      const drawX = 46 + (contentWidth - drawW) / 2;
      doc
        .roundedRect(drawX - 4, y - 4, drawW + 8, drawH + 8, 8)
        .fill(COLORS.blanco)
        .stroke(COLORS.beige);
      doc.image(prepared.buf, drawX, y, { width: drawW, height: drawH });

      y += drawH + 9;
      doc
        .fillColor(COLORS.marronClaro)
        .font('Helvetica-Oblique')
        .fontSize(8.5)
        .text(imgDef.caption, 46, y, { width: contentWidth, align: 'center', lineBreak: false });
      y += 20;
    }
  }

  // Numeración de páginas sin auto-page-break (lineBreak: false)
  const range = doc.bufferedPageRange();
  for (let i = 1; i < range.count; i++) {
    doc.switchToPage(i);
    doc
      .moveTo(46, pageHeight - 36)
      .lineTo(pageWidth - 46, pageHeight - 36)
      .lineWidth(0.6)
      .stroke(COLORS.beige);
    doc
      .fillColor(COLORS.marronClaro)
      .font('Helvetica')
      .fontSize(8.2)
      .text('La Rosinelda · Presentación y Manual de Usuario', 46, pageHeight - 28, {
        width: contentWidth / 2,
        lineBreak: false,
      })
      .text(`Página ${i} de ${range.count - 1}`, 46 + contentWidth / 2, pageHeight - 28, {
        width: contentWidth / 2,
        align: 'right',
        lineBreak: false,
      });
  }

  doc.end();

  await new Promise<void>((resolve, reject) => {
    outStream.on('finish', resolve);
    outStream.on('error', reject);
  });

  const sizeMb = (fs.statSync(OUTPUT_PDF).size / (1024 * 1024)).toFixed(2);
  console.log(`✅ PDF generado sin hojas en blanco: ${OUTPUT_PDF} (${sizeMb} MB, ${range.count} páginas)`);
}

generatePdf()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('❌ Error generando PDF:', err);
    process.exit(1);
  });
