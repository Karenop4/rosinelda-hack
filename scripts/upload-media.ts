import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { put } from '@vercel/blob';
import { eq } from 'drizzle-orm';
import { db } from '../src/server/db/client';
import {
  categorias,
  configuracion,
  insumos,
  productos,
  promociones,
  recetas,
} from '../src/server/db/schema';

const ROOT = path.resolve(__dirname, '../Rosinelda ');
const PHOTOS = path.join(ROOT, 'FOTOS DE PRODUCTO/fotografias exportadas');
const ARTES = path.join(ROOT, 'FOTOS DE PRODUCTO/ARTES FOTOGRÁFICOS');

async function uploadOptimizedImage(
  localPath: string,
  blobKey: string,
  maxWidth = 800,
): Promise<string> {
  const optimized = await sharp(localPath)
    .rotate()
    .resize({ width: maxWidth, withoutEnlargement: true })
    .webp({ quality: 80 })
    .toBuffer();

  const blob = await put(blobKey, optimized, {
    access: 'private',
    contentType: 'image/webp',
    allowOverwrite: true,
  });

  const kb = Math.round(optimized.length / 1024);
  console.log(`  ↳ ${blobKey} (${kb} KB WebP)`);
  return `/api/media?url=${encodeURIComponent(blob.url)}`;
}

async function main() {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    throw new Error('Falta BLOB_READ_WRITE_TOKEN en .env.local');
  }
  console.log('🚀 Optimizando a WebP y alineando catálogo real de La Rosinelda...');

  // Asegurar categoría Cafetería / Postres para waffles, crepes, sánduches, desayunos
  await db
    .insert(categorias)
    .values({ nombre: 'Cafetería y Postres', tipo: 'otro', orden: 6, activo: 1 })
    .onConflictDoNothing({ target: categorias.nombre });

  const allCats = await db.select().from(categorias);
  const catByName = new Map(allCats.map((c) => [c.nombre, c.id]));

  const allInsumos = await db.select().from(insumos);
  const insumoByName = new Map(allInsumos.map((i) => [i.nombre, i.id]));
  const defaultInsumoId = insumoByName.get('Copa Desechable') ?? allInsumos[0]?.id;

  // Catálogo real alineado con las 20 carpetas de Rosinelda /FOTOS DE PRODUCTO/fotografias exportadas
  const realCatalog: Array<{
    nombre: string;
    categoria: string;
    descripcion: string;
    precioCentavos: number;
    destacado: number;
    file: string;
    key: string;
    receta: Array<{ insumo: string; cantidad: number }>;
  }> = [
    {
      nombre: 'Copa Rosinelda',
      categoria: 'Copas',
      descripcion: 'Nuestra especialidad desde 1988: helado artesanal, fruta fresca y crema chantilly.',
      precioCentavos: 350,
      destacado: 1,
      file: path.join(PHOTOS, '01 copa rosinelda/P1145962.jpg'),
      key: 'rosinelda/webp/copa-rosinelda.webp',
      receta: [{ insumo: 'Copa Desechable', cantidad: 1 }, { insumo: 'Helado de Mora', cantidad: 90 }, { insumo: 'Crema Chantilly', cantidad: 30 }],
    },
    {
      nombre: 'Copa Tropical',
      categoria: 'Copas',
      descripcion: 'Helado artesanal de frutas tropicales con fruta picada fresca.',
      precioCentavos: 325,
      destacado: 1,
      file: path.join(PHOTOS, '02 copa tropical/P1146080.jpg'),
      key: 'rosinelda/webp/copa-tropical.webp',
      receta: [{ insumo: 'Copa Desechable', cantidad: 1 }, { insumo: 'Helado de Taxo', cantidad: 90 }, { insumo: 'Fruta Picada Mix', cantidad: 80 }],
    },
    {
      nombre: 'Copa Amor',
      categoria: 'Copas',
      descripcion: 'Combinación romántica de frutilla, vainilla, salsa de chocolate y crema.',
      precioCentavos: 350,
      destacado: 1,
      file: path.join(PHOTOS, '03 copa amor/P1146094.jpg'),
      key: 'rosinelda/webp/copa-amor.webp',
      receta: [{ insumo: 'Copa Desechable', cantidad: 1 }, { insumo: 'Helado de Frutilla', cantidad: 100 }, { insumo: 'Crema Chantilly', cantidad: 30 }],
    },
    {
      nombre: 'Copa Mix',
      categoria: 'Copas',
      descripcion: 'Mezcla de sabores clásicos con fruta de temporada.',
      precioCentavos: 325,
      destacado: 0,
      file: path.join(PHOTOS, '04 copa mix/P1146060.jpg'),
      key: 'rosinelda/webp/copa-mix.webp',
      receta: [{ insumo: 'Copa Desechable', cantidad: 1 }, { insumo: 'Helado de Vainilla', cantidad: 90 }, { insumo: 'Fruta Picada Mix', cantidad: 80 }],
    },
    {
      nombre: 'Copa Payaso',
      categoria: 'Copas',
      descripcion: 'La favorita de los niños con cono invertido y colores alegres.',
      precioCentavos: 275,
      destacado: 0,
      file: path.join(PHOTOS, '05 copa payaso/P1146156.jpg'),
      key: 'rosinelda/webp/copa-payaso.webp',
      receta: [{ insumo: 'Copa Desechable', cantidad: 1 }, { insumo: 'Cono Simple', cantidad: 1 }, { insumo: 'Helado de Vainilla', cantidad: 90 }],
    },
    {
      nombre: 'Banana Split',
      categoria: 'Copas',
      descripcion: 'Tres bolas de helado con banano fresco, salsa de chocolate y chantilly.',
      precioCentavos: 400,
      destacado: 1,
      file: path.join(PHOTOS, '06 banana split/P1145977.jpg'),
      key: 'rosinelda/webp/banana-split.webp',
      receta: [{ insumo: 'Copa Desechable', cantidad: 1 }, { insumo: 'Helado de Chocolate', cantidad: 80 }, { insumo: 'Salsa de Chocolate', cantidad: 30 }],
    },
    {
      nombre: 'Fresas con Crema',
      categoria: 'Copas',
      descripcion: 'Frutillas frescas de Imbabura con crema chantilly de la casa.',
      precioCentavos: 275,
      destacado: 1,
      file: path.join(PHOTOS, '07 fresas con crema/P1146045.jpg'),
      key: 'rosinelda/webp/fresas-con-crema.webp',
      receta: [{ insumo: 'Copa Desechable', cantidad: 1 }, { insumo: 'Fruta Picada Mix', cantidad: 120 }, { insumo: 'Crema Chantilly', cantidad: 40 }],
    },
    {
      nombre: 'Duraznos con Crema',
      categoria: 'Copas',
      descripcion: 'Duraznos en almíbar artesanal bañados en crema suave.',
      precioCentavos: 275,
      destacado: 0,
      file: path.join(PHOTOS, '08 duraznos con crema/P1146166.jpg'),
      key: 'rosinelda/webp/duraznos-con-crema.webp',
      receta: [{ insumo: 'Copa Desechable', cantidad: 1 }, { insumo: 'Fruta Picada Mix', cantidad: 120 }, { insumo: 'Crema Chantilly', cantidad: 40 }],
    },
    {
      nombre: 'Ensalada de Frutas',
      categoria: 'Copas',
      descripcion: 'Frutas frescas picadas al momento con bola de helado opcional.',
      precioCentavos: 300,
      destacado: 0,
      file: path.join(PHOTOS, '09 ensalada de frutas/P1144718.jpg'),
      key: 'rosinelda/webp/ensalada-frutas.webp',
      receta: [{ insumo: 'Copa Desechable', cantidad: 1 }, { insumo: 'Fruta Picada Mix', cantidad: 160 }],
    },
    {
      nombre: 'Copa Frisky',
      categoria: 'Copas',
      descripcion: 'Copa refrescante de sabores frutales con topping crocante.',
      precioCentavos: 325,
      destacado: 0,
      file: path.join(PHOTOS, '10 copa frisky/P1145865.jpg'),
      key: 'rosinelda/webp/copa-frisky.webp',
      receta: [{ insumo: 'Copa Desechable', cantidad: 1 }, { insumo: 'Helado de Coco', cantidad: 100 }],
    },
    {
      nombre: 'Frozen de Sabores',
      categoria: 'Bebidas',
      descripcion: 'Bebida frappé 100 % natural de fruta congelada.',
      precioCentavos: 225,
      destacado: 0,
      file: path.join(PHOTOS, '11 Frozen de sabores/P1146127.jpg'),
      key: 'rosinelda/webp/frozen-sabores.webp',
      receta: [{ insumo: 'Copa Desechable', cantidad: 1 }, { insumo: 'Helado de Mora', cantidad: 100 }],
    },
    {
      nombre: 'Granizados de Sabores',
      categoria: 'Bebidas',
      descripcion: 'Hielo triturado con jarabes artesanales de fruta natural.',
      precioCentavos: 200,
      destacado: 0,
      file: path.join(PHOTOS, '12 Granizados de sabores/P1146120 Granizados de sabores.jpg'),
      key: 'rosinelda/webp/granizados-sabores.webp',
      receta: [{ insumo: 'Copa Desechable', cantidad: 1 }, { insumo: 'Helado de Frutilla', cantidad: 100 }],
    },
    {
      nombre: 'Granizado Natural de Naranjilla',
      categoria: 'Bebidas',
      descripcion: 'Granizado refrescante de pulpa natural de naranjilla.',
      precioCentavos: 200,
      destacado: 0,
      file: path.join(PHOTOS, '13 Granizado natural/P1146110 Granizados de sabores.jpg'),
      key: 'rosinelda/webp/granizado-natural.webp',
      receta: [{ insumo: 'Copa Desechable', cantidad: 1 }, { insumo: 'Helado de Naranjilla', cantidad: 100 }],
    },
    {
      nombre: 'Helados de Palo',
      categoria: 'Sabores',
      descripcion: 'Paletas artesanales 100 % naturales elaboradas con fruta fresca.',
      precioCentavos: 125,
      destacado: 1,
      file: path.join(PHOTOS, '14 Helados de palo/P1144726.jpg'),
      key: 'rosinelda/webp/helados-palo.webp',
      receta: [{ insumo: 'Helado de Mora', cantidad: 90 }],
    },
    {
      nombre: 'Sánduches de la Casa',
      categoria: 'Cafetería y Postres',
      descripcion: 'Sánduche caliente recién preparado ideal para acompañar tu café.',
      precioCentavos: 275,
      destacado: 0,
      file: path.join(PHOTOS, '15 sanduches/P1144837.jpg'),
      key: 'rosinelda/webp/sanduches.webp',
      receta: [{ insumo: 'Copa Desechable', cantidad: 1 }],
    },
    {
      nombre: 'Crepes Artesanales',
      categoria: 'Cafetería y Postres',
      descripcion: 'Crepe dorado con fruta fresca, helado y salsa de chocolate.',
      precioCentavos: 350,
      destacado: 0,
      file: path.join(PHOTOS, '16 crepes/P1146006.jpg'),
      key: 'rosinelda/webp/crepes.webp',
      receta: [{ insumo: 'Fruta Picada Mix', cantidad: 80 }, { insumo: 'Salsa de Chocolate', cantidad: 25 }],
    },
    {
      nombre: 'Waffles Rosinelda',
      categoria: 'Cafetería y Postres',
      descripcion: 'Waffle crujiente con bola de helado artesanal y frutas frescas.',
      precioCentavos: 375,
      destacado: 1,
      file: path.join(PHOTOS, '17 waffles/P1145909.jpg'),
      key: 'rosinelda/webp/waffles.webp',
      receta: [{ insumo: 'Helado de Vainilla', cantidad: 90 }, { insumo: 'Fruta Picada Mix', cantidad: 80 }],
    },
    {
      nombre: 'Desayuno Rosinelda',
      categoria: 'Cafetería y Postres',
      descripcion: 'Desayuno completo con café, jugo natural y acompañamiento.',
      precioCentavos: 450,
      destacado: 0,
      file: path.join(PHOTOS, '18 desayuno/P1160659.jpg'),
      key: 'rosinelda/webp/desayuno.webp',
      receta: [{ insumo: 'Leche Fresca', cantidad: 200 }, { insumo: 'Fruta Picada Mix', cantidad: 80 }],
    },
    {
      nombre: 'Afogato',
      categoria: 'Bebidas',
      descripcion: 'Espresso caliente servido sobre helado artesanal de vainilla.',
      precioCentavos: 250,
      destacado: 0,
      file: path.join(PHOTOS, '19 afogato/P1144877.jpg'),
      key: 'rosinelda/webp/afogato.webp',
      receta: [{ insumo: 'Copa Desechable', cantidad: 1 }, { insumo: 'Helado de Vainilla', cantidad: 80 }],
    },
    {
      nombre: 'Latte Frío',
      categoria: 'Bebidas',
      descripcion: 'Café frío artesanal con leche fresca y toque de vainilla.',
      precioCentavos: 225,
      destacado: 0,
      file: path.join(PHOTOS, '20 late frio/P1144848.jpg'),
      key: 'rosinelda/webp/latte-frio.webp',
      receta: [{ insumo: 'Copa Desechable', cantidad: 1 }, { insumo: 'Leche Fresca', cantidad: 220 }],
    },
  ];

  const existingProds = await db.select().from(productos);
  const existingByName = new Map(existingProds.map((p) => [p.nombre, p]));

  for (const item of realCatalog) {
    // Resolver archivo (si el nombre exacto no existe, tomar el primer .jpg de la carpeta)
    let filePath = item.file;
    if (!fs.existsSync(filePath)) {
      const dir = path.dirname(filePath);
      if (fs.existsSync(dir)) {
        const firstJpg = fs
          .readdirSync(dir)
          .find((f) => !f.startsWith('._') && /\.(jpg|jpeg|png)$/i.test(f));
        if (firstJpg) filePath = path.join(dir, firstJpg);
      }
    }
    if (!fs.existsSync(filePath)) {
      console.warn(`⚠️ Sin foto para ${item.nombre}`);
      continue;
    }

    const url = await uploadOptimizedImage(filePath, item.key, 800);
    const existing = existingByName.get(item.nombre);
    const catId = catByName.get(item.categoria) ?? allCats[0].id;

    if (existing) {
      await db
        .update(productos)
        .set({ imagenUrl: url, descripcion: item.descripcion, destacado: item.destacado })
        .where(eq(productos.id, existing.id));
    } else {
      const [inserted] = await db
        .insert(productos)
        .values({
          categoriaId: catId,
          nombre: item.nombre,
          descripcion: item.descripcion,
          precioCentavos: item.precioCentavos,
          imagenUrl: url,
          activo: 1,
          destacado: item.destacado,
        })
        .returning({ id: productos.id });

      for (const r of item.receta) {
        const insId = insumoByName.get(r.insumo) ?? defaultInsumoId;
        if (!insId) continue;
        await db
          .insert(recetas)
          .values({ productoId: inserted.id, insumoId: insId, cantidad: r.cantidad })
          .onConflictDoNothing();
      }
    }
  }

  // Promociones con artes reales comprimidos a WebP
  const promoFiles = [
    path.join(ARTES, 'ARTES Rosinelda 1ra parte-01.jpg'),
    path.join(ARTES, 'ARTES Rosinelda 1ra parte-02.jpg'),
    path.join(ARTES, 'ARTES Rosinelda 1ra parte-03.jpg'),
  ];
  const allPromos = await db.select().from(promociones);
  for (let i = 0; i < allPromos.length; i++) {
    const f = promoFiles[i % promoFiles.length];
    if (!fs.existsSync(f)) continue;
    const url = await uploadOptimizedImage(f, `rosinelda/webp/promo-${i + 1}.webp`, 800);
    await db
      .update(promociones)
      .set({ imagenUrl: url })
      .where(eq(promociones.id, allPromos[i].id));
  }

  // Portada Hero optimizada a WebP
  const portadaPath = path.join(ROOT, 'Copia de foto portada ROSINELDA v2.0-07.jpg');
  if (fs.existsSync(portadaPath)) {
    const heroImgUrl = await uploadOptimizedImage(
      portadaPath,
      'rosinelda/webp/portada-hero.webp',
      1280,
    );
    await db
      .insert(configuracion)
      .values({ clave: 'hero_image_url', valor: heroImgUrl })
      .onConflictDoUpdate({ target: configuracion.clave, set: { valor: heroImgUrl } });
  }

  console.log('✅ Catálogo real de La Rosinelda alineado y todas las imágenes optimizadas a WebP en Vercel Blob.');
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('❌ Error:', err);
    process.exit(1);
  });
