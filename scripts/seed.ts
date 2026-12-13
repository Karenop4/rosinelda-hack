import { config } from 'dotenv';
config({ path: '.env.local' });
config();

import bcrypt from 'bcryptjs';
import { eq, sql } from 'drizzle-orm';
import { db } from '../src/server/db/client';
import {
  usuarios,
  categorias,
  productos,
  insumos,
  recetas,
  clientes,
  secuencias,
  promociones,
  configuracion,
  movimientosInventario,
  intentosPago,
  facturas,
  ventaDetalle,
  ventas,
} from '../src/server/db/schema';

const isReset = process.argv.includes('--reset');

async function resetDatabase() {
  console.log('🧹 Limpiando tablas (--reset)...');
  await db.delete(movimientosInventario);
  await db.delete(intentosPago);
  await db.delete(facturas);
  await db.delete(ventaDetalle);
  await db.delete(ventas);
  await db.delete(promociones);
  await db.delete(recetas);
  await db.delete(productos);
  await db.delete(categorias);
  await db.delete(insumos);
  await db.delete(clientes);
  await db.delete(usuarios);
  await db.delete(secuencias);
  await db.delete(configuracion);
  // Reiniciar autoincrement de SQLite
  await db.run(sql`DELETE FROM sqlite_sequence`).catch(() => {});
}

async function seed() {
  const target = process.env.TURSO_DATABASE_URL || 'file:local.db';
  const safeTarget = target.startsWith('file:') ? target : new URL(target).host;
  console.log(`🍦 Iniciando seed de La Rosinelda en ${safeTarget}...`);

  if (isReset) {
    await resetDatabase();
  }

  // 1. Usuarios
  const adminHash = await bcrypt.hash('Admin2026!', 10);
  const cajeroHash = await bcrypt.hash('Cajero2026!', 10);

  await db
    .insert(usuarios)
    .values([
      {
        nombre: 'Administradora Rosinelda',
        email: 'admin@rosinelda.test',
        passwordHash: adminHash,
        rol: 'admin',
        activo: 1,
      },
      {
        nombre: 'Cajero Principal',
        email: 'cajero@rosinelda.test',
        passwordHash: cajeroHash,
        rol: 'cajero',
        activo: 1,
      },
      {
        nombre: 'Cajero Turno Tarde',
        email: 'cajero2@rosinelda.test',
        passwordHash: cajeroHash,
        rol: 'cajero',
        activo: 1,
      },
      {
        nombre: 'Cajero Fin de Semana',
        email: 'cajero3@rosinelda.test',
        passwordHash: cajeroHash,
        rol: 'cajero',
        activo: 1,
      },
    ])
    .onConflictDoNothing({ target: usuarios.email });

  // 2. Configuración del local
  const configRows = [
    { clave: 'iva_bp', valor: '1500' },
    { clave: 'nombre_local', valor: 'La Rosinelda' },
    { clave: 'direccion', valor: 'Av. Mariano Acosta y Bolívar, Ibarra, Imbabura, Ecuador' },
    { clave: 'telefono', valor: '06-295-1988' },
    { clave: 'whatsapp', valor: '593991234567' },
    { clave: 'email', valor: 'hola@larosinelda.ec' },
    { clave: 'horario', valor: 'Lunes a Domingo · 09:00 a 20:30' },
    { clave: 'ruc_local', valor: '1099999999001' },
    { clave: 'establecimiento', valor: '001' },
    { clave: 'punto_emision', valor: '001' },
    {
      clave: 'historia',
      valor:
        'Heladería, frutería y cafetería icónica y tradicional de Ibarra que abre sus puertas desde 1988 para brindar productos 100 % naturales, preparados artesanalmente con frutas frescas escogidas meticulosamente.',
    },
    {
      clave: 'redes',
      valor: JSON.stringify({
        instagram: 'https://www.instagram.com/rosinelda_ec',
        facebook: 'https://www.facebook.com/rosineldaec/?locale=es_LA',
      }),
    },
  ];

  await db
    .insert(configuracion)
    .values(configRows)
    .onConflictDoNothing({ target: configuracion.clave });

  // 3. Secuencia de factura
  await db
    .insert(secuencias)
    .values({ nombre: 'factura', valor: 0 })
    .onConflictDoNothing({ target: secuencias.nombre });

  // 4. Clientes
  await db
    .insert(clientes)
    .values([
      {
        tipoIdentificacion: 'consumidor_final',
        identificacion: '9999999999999',
        nombre: 'Consumidor final',
        email: null,
        telefono: null,
        direccion: 'Ibarra',
      },
      {
        tipoIdentificacion: 'cedula',
        identificacion: '1002345678',
        nombre: 'María Fernanda Andrade',
        email: 'm.andrade@ejemplo.test',
        telefono: '0991112233',
        direccion: 'Barrio El Olivo, Ibarra',
      },
      {
        tipoIdentificacion: 'cedula',
        identificacion: '1003456789',
        nombre: 'Carlos Eduardo Benítez',
        email: 'c.benitez@ejemplo.test',
        telefono: '0984445566',
        direccion: 'Av. Atahualpa, Ibarra',
      },
      {
        tipoIdentificacion: 'ruc',
        identificacion: '1090123456001',
        nombre: 'Eventos Imbabura S.A. (Ficticio)',
        email: 'compras@eventos-imbabura.test',
        telefono: '06-295-0000',
        direccion: 'Parque Pedro Moncayo, Ibarra',
      },
    ])
    .onConflictDoNothing({ target: clientes.identificacion });

  // 5. Categorías
  const categoriasData = [
    { nombre: 'Sabores', tipo: 'sabor' as const, orden: 1 },
    { nombre: 'Conos', tipo: 'cono' as const, orden: 2 },
    { nombre: 'Copas', tipo: 'copa' as const, orden: 3 },
    { nombre: 'Toppings', tipo: 'topping' as const, orden: 4 },
    { nombre: 'Bebidas', tipo: 'bebida' as const, orden: 5 },
  ];

  await db
    .insert(categorias)
    .values(categoriasData.map((cat) => ({ ...cat, activo: 1 })))
    .onConflictDoNothing({ target: categorias.nombre });

  const allCats = await db.select().from(categorias);
  const catByName = new Map(allCats.map((c) => [c.nombre, c.id]));

  // 6. Insumos (15 insumos; 2 bajo stock mínimo para demostrar alerta)
  const insumosData = [
    { nombre: 'Helado de Mora', unidad: 'g' as const, stockActual: 4000, stockMinimo: 800, costoUnitarioCentavos: 2 },
    { nombre: 'Helado de Taxo', unidad: 'g' as const, stockActual: 3500, stockMinimo: 800, costoUnitarioCentavos: 2 },
    { nombre: 'Helado de Coco', unidad: 'g' as const, stockActual: 3000, stockMinimo: 700, costoUnitarioCentavos: 2 },
    { nombre: 'Helado de Chocolate', unidad: 'g' as const, stockActual: 4200, stockMinimo: 900, costoUnitarioCentavos: 2 },
    { nombre: 'Helado de Vainilla', unidad: 'g' as const, stockActual: 4500, stockMinimo: 900, costoUnitarioCentavos: 2 },
    { nombre: 'Helado de Naranjilla', unidad: 'g' as const, stockActual: 3200, stockMinimo: 700, costoUnitarioCentavos: 2 },
    { nombre: 'Helado de Guanábana', unidad: 'g' as const, stockActual: 2800, stockMinimo: 700, costoUnitarioCentavos: 2 },
    { nombre: 'Helado de Frutilla', unidad: 'g' as const, stockActual: 3800, stockMinimo: 800, costoUnitarioCentavos: 2 },
    { nombre: 'Cono Simple', unidad: 'unidad' as const, stockActual: 150, stockMinimo: 30, costoUnitarioCentavos: 10 },
    { nombre: 'Cono Waffle', unidad: 'unidad' as const, stockActual: 120, stockMinimo: 25, costoUnitarioCentavos: 20 },
    { nombre: 'Copa Desechable', unidad: 'unidad' as const, stockActual: 200, stockMinimo: 40, costoUnitarioCentavos: 15 },
    { nombre: 'Leche Fresca', unidad: 'ml' as const, stockActual: 10000, stockMinimo: 2000, costoUnitarioCentavos: 1 },
    { nombre: 'Fruta Picada Mix', unidad: 'g' as const, stockActual: 3000, stockMinimo: 600, costoUnitarioCentavos: 2 },
    // 2 insumos intencionalmente bajo el mínimo:
    { nombre: 'Crema Chantilly', unidad: 'ml' as const, stockActual: 250, stockMinimo: 500, costoUnitarioCentavos: 3 },
    { nombre: 'Salsa de Chocolate', unidad: 'ml' as const, stockActual: 180, stockMinimo: 400, costoUnitarioCentavos: 3 },
  ];

  await db
    .insert(insumos)
    .values(insumosData.map((ins) => ({ ...ins, activo: 1 })))
    .onConflictDoNothing({ target: insumos.nombre });

  const allInsumos = await db.select().from(insumos);
  const insumoByName = new Map(allInsumos.map((i) => [i.nombre, i.id]));

  // 7. Productos (20 productos) + recetas
  const placeholder = '/vibe/placeholder-helado.svg';
  const productosData: Array<{
    categoria: string;
    nombre: string;
    descripcion: string;
    precioCentavos: number;
    destacado: number;
    receta: Array<{ insumo: string; cantidad: number }>;
  }> = [
    // Sabores (porciones / bolas)
    {
      categoria: 'Sabores',
      nombre: 'Helado de Mora',
      descripcion: 'Helado artesanal 100% natural de mora de castilla.',
      precioCentavos: 125,
      destacado: 1,
      receta: [{ insumo: 'Helado de Mora', cantidad: 100 }],
    },
    {
      categoria: 'Sabores',
      nombre: 'Helado de Taxo',
      descripcion: 'Tradicional helado de taxo andino, fresco y aromático.',
      precioCentavos: 125,
      destacado: 1,
      receta: [{ insumo: 'Helado de Taxo', cantidad: 100 }],
    },
    {
      categoria: 'Sabores',
      nombre: 'Helado de Coco',
      descripcion: 'Cremoso helado de coco natural rallado.',
      precioCentavos: 125,
      destacado: 0,
      receta: [{ insumo: 'Helado de Coco', cantidad: 100 }],
    },
    {
      categoria: 'Sabores',
      nombre: 'Helado de Chocolate',
      descripcion: 'Helado de cacao ecuatoriano intenso y suave.',
      precioCentavos: 125,
      destacado: 1,
      receta: [{ insumo: 'Helado de Chocolate', cantidad: 100 }],
    },
    {
      categoria: 'Sabores',
      nombre: 'Helado de Vainilla',
      descripcion: 'Clásica vainilla cremosa de la casa desde 1988.',
      precioCentavos: 115,
      destacado: 0,
      receta: [{ insumo: 'Helado de Vainilla', cantidad: 100 }],
    },
    {
      categoria: 'Sabores',
      nombre: 'Helado de Naranjilla',
      descripcion: 'Refrescante helado de naranjilla recién exprimida.',
      precioCentavos: 125,
      destacado: 0,
      receta: [{ insumo: 'Helado de Naranjilla', cantidad: 100 }],
    },
    {
      categoria: 'Sabores',
      nombre: 'Helado de Guanábana',
      descripcion: 'Pulpa natural de guanábana con textura aterciopelada.',
      precioCentavos: 130,
      destacado: 0,
      receta: [{ insumo: 'Helado de Guanábana', cantidad: 100 }],
    },
    {
      categoria: 'Sabores',
      nombre: 'Helado de Frutilla',
      descripcion: 'Elaborado con frutillas frescas de Imbabura.',
      precioCentavos: 125,
      destacado: 1,
      receta: [{ insumo: 'Helado de Frutilla', cantidad: 100 }],
    },
    // Conos
    {
      categoria: 'Conos',
      nombre: 'Cono Simple',
      descripcion: 'Barquillo crujiente clásico para 1 o 2 sabores.',
      precioCentavos: 50,
      destacado: 0,
      receta: [{ insumo: 'Cono Simple', cantidad: 1 }],
    },
    {
      categoria: 'Conos',
      nombre: 'Cono Waffle Artesanal',
      descripcion: 'Cono waffle dorado y crocante recién horneado.',
      precioCentavos: 85,
      destacado: 0,
      receta: [{ insumo: 'Cono Waffle', cantidad: 1 }],
    },
    // Copas
    {
      categoria: 'Copas',
      nombre: 'Copa Rosinelda',
      descripcion: 'Nuestra especialidad: helado de mora y vainilla, fruta fresca y crema chantilly.',
      precioCentavos: 350,
      destacado: 1,
      receta: [
        { insumo: 'Copa Desechable', cantidad: 1 },
        { insumo: 'Helado de Mora', cantidad: 90 },
        { insumo: 'Helado de Vainilla', cantidad: 90 },
        { insumo: 'Fruta Picada Mix', cantidad: 80 },
        { insumo: 'Crema Chantilly', cantidad: 30 },
      ],
    },
    {
      categoria: 'Copas',
      nombre: 'Copa Tropical',
      descripcion: 'Combinación de taxo, coco, fruta picada y toque de salsa.',
      precioCentavos: 325,
      destacado: 1,
      receta: [
        { insumo: 'Copa Desechable', cantidad: 1 },
        { insumo: 'Helado de Taxo', cantidad: 90 },
        { insumo: 'Helado de Coco', cantidad: 90 },
        { insumo: 'Fruta Picada Mix', cantidad: 100 },
      ],
    },
    {
      categoria: 'Copas',
      nombre: 'Banana Split',
      descripcion: 'Tres sabores clásicos con salsa de chocolate y crema chantilly.',
      precioCentavos: 400,
      destacado: 1,
      receta: [
        { insumo: 'Copa Desechable', cantidad: 1 },
        { insumo: 'Helado de Vainilla', cantidad: 80 },
        { insumo: 'Helado de Chocolate', cantidad: 80 },
        { insumo: 'Helado de Frutilla', cantidad: 80 },
        { insumo: 'Salsa de Chocolate', cantidad: 30 },
        { insumo: 'Crema Chantilly', cantidad: 30 },
      ],
    },
    {
      categoria: 'Copas',
      nombre: 'Fresas con Crema',
      descripcion: 'Frutillas frescas bañadas en crema chantilly de la casa.',
      precioCentavos: 275,
      destacado: 0,
      receta: [
        { insumo: 'Copa Desechable', cantidad: 1 },
        { insumo: 'Fruta Picada Mix', cantidad: 120 },
        { insumo: 'Crema Chantilly', cantidad: 50 },
      ],
    },
    // Toppings
    {
      categoria: 'Toppings',
      nombre: 'Salsa de Chocolate',
      descripcion: 'Porción extra de salsa tibia de cacao.',
      precioCentavos: 50,
      destacado: 0,
      receta: [{ insumo: 'Salsa de Chocolate', cantidad: 25 }],
    },
    {
      categoria: 'Toppings',
      nombre: 'Crema Chantilly Extra',
      descripcion: 'Copete de crema batida suave.',
      precioCentavos: 60,
      destacado: 0,
      receta: [{ insumo: 'Crema Chantilly', cantidad: 30 }],
    },
    {
      categoria: 'Toppings',
      nombre: 'Fruta Picada Fresca',
      descripcion: 'Porción adicional de fruta de temporada.',
      precioCentavos: 75,
      destacado: 0,
      receta: [{ insumo: 'Fruta Picada Mix', cantidad: 60 }],
    },
    // Bebidas
    {
      categoria: 'Bebidas',
      nombre: 'Batido de Frutilla',
      descripcion: 'Batido cremoso con leche fresca y helado de frutilla.',
      precioCentavos: 250,
      destacado: 1,
      receta: [
        { insumo: 'Copa Desechable', cantidad: 1 },
        { insumo: 'Leche Fresca', cantidad: 250 },
        { insumo: 'Helado de Frutilla', cantidad: 100 },
      ],
    },
    {
      categoria: 'Bebidas',
      nombre: 'Latte Frío',
      descripcion: 'Café frío artesanal con leche fresca y toque de vainilla.',
      precioCentavos: 225,
      destacado: 0,
      receta: [
        { insumo: 'Copa Desechable', cantidad: 1 },
        { insumo: 'Leche Fresca', cantidad: 220 },
        { insumo: 'Helado de Vainilla', cantidad: 50 },
      ],
    },
    {
      categoria: 'Bebidas',
      nombre: 'Granizado Natural de Naranjilla',
      descripcion: 'Hielo triturado con pulpa natural de naranjilla.',
      precioCentavos: 200,
      destacado: 0,
      receta: [
        { insumo: 'Copa Desechable', cantidad: 1 },
        { insumo: 'Helado de Naranjilla', cantidad: 120 },
      ],
    },
  ];

  const existingProducts = await db.select().from(productos);
  const existingByName = new Map(existingProducts.map((p) => [p.nombre, p.id]));

  const missingProducts = productosData
    .filter((item) => !existingByName.has(item.nombre) && catByName.has(item.categoria))
    .map((item) => ({
      categoriaId: catByName.get(item.categoria)!,
      nombre: item.nombre,
      descripcion: item.descripcion,
      precioCentavos: item.precioCentavos,
      imagenUrl: placeholder,
      activo: 1,
      destacado: item.destacado,
    }));

  if (missingProducts.length > 0) {
    const inserted = await db
      .insert(productos)
      .values(missingProducts)
      .returning({ id: productos.id, nombre: productos.nombre });
    for (const p of inserted) {
      existingByName.set(p.nombre, p.id);
    }
  }

  const recetaRows = productosData.flatMap((item) => {
    const productoId = existingByName.get(item.nombre);
    if (!productoId) return [];
    return item.receta
      .map((r) => {
        const insumoId = insumoByName.get(r.insumo);
        return insumoId ? { productoId, insumoId, cantidad: r.cantidad } : null;
      })
      .filter((r): r is { productoId: number; insumoId: number; cantidad: number } => r !== null);
  });

  if (recetaRows.length > 0) {
    await db.insert(recetas).values(recetaRows).onConflictDoNothing();
  }

  // 8. Promociones (2 vigentes + 1 vencida para demostrar filtro de fechas)
  const existingPromos = await db.select().from(promociones);
  if (existingPromos.length === 0) {
    const now = new Date();
    const pastStart = new Date(now.getTime() - 40 * 86400000).toISOString().slice(0, 10);
    const pastEnd = new Date(now.getTime() - 10 * 86400000).toISOString().slice(0, 10);
    const activeStart = new Date(now.getTime() - 5 * 86400000).toISOString().slice(0, 10);
    const activeEnd = new Date(now.getTime() + 30 * 86400000).toISOString().slice(0, 10);

    const copaRosineldRow = await db
      .select()
      .from(productos)
      .where(eq(productos.nombre, 'Copa Rosinelda'))
      .limit(1);

    await db.insert(promociones).values([
      {
        titulo: 'Martes de Copa Rosinelda · 15 % OFF',
        descripcion: 'Disfruta nuestra icónica Copa Rosinelda con 15 % de descuento durante todo el mes.',
        imagenUrl: placeholder,
        productoId: copaRosineldRow[0]?.id ?? null,
        tipoDescuento: 'porcentaje',
        valorDescuento: 1500,
        fechaInicio: activeStart,
        fechaFin: activeEnd,
        activa: 1,
      },
      {
        titulo: 'Combo Tardes de Ibarra',
        descripcion: 'Lleva 2 helados artesanales de fruta natural y recibe un topping con $0.50 de descuento.',
        imagenUrl: placeholder,
        productoId: null,
        tipoDescuento: 'monto',
        valorDescuento: 50,
        fechaInicio: activeStart,
        fechaFin: activeEnd,
        activa: 1,
      },
      {
        titulo: 'Promoción de Verano (Vencida)',
        descripcion: 'Esta promoción ya expiró y no debe mostrarse en el sitio público.',
        imagenUrl: placeholder,
        productoId: null,
        tipoDescuento: 'porcentaje',
        valorDescuento: 2000,
        fechaInicio: pastStart,
        fechaFin: pastEnd,
        activa: 1,
      },
    ]);
  }

  console.log('✅ Seed completado con éxito.');
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('❌ Error en seed:', err);
    process.exit(1);
  });
