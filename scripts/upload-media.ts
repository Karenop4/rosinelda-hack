import fs from 'node:fs';
import path from 'node:path';
import { put } from '@vercel/blob';
import { eq } from 'drizzle-orm';
import { db } from '../src/server/db/client';
import { configuracion, productos, promociones } from '../src/server/db/schema';

const ROOT = path.resolve(__dirname, '../Rosinelda ');
const PHOTOS = path.join(ROOT, 'FOTOS DE PRODUCTO/fotografias exportadas');
const ARTES = path.join(ROOT, 'FOTOS DE PRODUCTO/ARTES FOTOGRÁFICOS');

async function uploadFile(localPath: string, blobKey: string, contentType: string): Promise<string> {
  const buf = fs.readFileSync(localPath);
  const blob = await put(blobKey, buf, {
    access: 'private',
    contentType,
    allowOverwrite: true,
  });
  return `/api/media?url=${encodeURIComponent(blob.url)}`;
}

async function main() {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    throw new Error('Falta BLOB_READ_WRITE_TOKEN en .env.local');
  }
  console.log('📸 Subiendo fotos reales y video promocional de La Rosinelda a Vercel Blob...');

  // 1. Mapeo de productos a fotos reales
  const productPhotoMap: Array<{ productoNombre: string; file: string; key: string }> = [
    { productoNombre: 'Copa Rosinelda', file: path.join(PHOTOS, '01 copa rosinelda/P1145962.jpg'), key: 'rosinelda/productos/copa-rosinelda.jpg' },
    { productoNombre: 'Copa Tropical', file: path.join(PHOTOS, '02 copa tropical/P1146080.jpg'), key: 'rosinelda/productos/copa-tropical.jpg' },
    { productoNombre: 'Banana Split', file: path.join(PHOTOS, '06 banana split/P1145977.jpg'), key: 'rosinelda/productos/banana-split.jpg' },
    { productoNombre: 'Fresas con Crema', file: path.join(PHOTOS, '07 fresas con crema/P1146045.jpg'), key: 'rosinelda/productos/fresas-con-crema.jpg' },
    { productoNombre: 'Fruta Picada Fresca', file: path.join(PHOTOS, '09 ensalada de frutas/P1144718.jpg'), key: 'rosinelda/productos/ensalada-frutas.jpg' },
    { productoNombre: 'Latte Frío', file: path.join(PHOTOS, '20 late frio/P1144848.jpg'), key: 'rosinelda/productos/latte-frio.jpg' },
    { productoNombre: 'Granizado Natural de Naranjilla', file: path.join(PHOTOS, '13 Granizado natural/P1146110 Granizados de sabores.jpg'), key: 'rosinelda/productos/granizado-natural.jpg' },
    { productoNombre: 'Batido de Frutilla', file: path.join(PHOTOS, '12 Granizados de sabores/P1146120 Granizados de sabores.jpg'), key: 'rosinelda/productos/batido-frutilla.jpg' },
    { productoNombre: 'Helado de Mora', file: path.join(PHOTOS, '14 Helados de palo/P1144726.jpg'), key: 'rosinelda/productos/helado-mora.jpg' },
    { productoNombre: 'Helado de Frutilla', file: path.join(PHOTOS, '14 Helados de palo/P1144734.jpg'), key: 'rosinelda/productos/helado-frutilla.jpg' },
    { productoNombre: 'Helado de Taxo', file: path.join(PHOTOS, '03 copa amor/P1146094.jpg'), key: 'rosinelda/productos/helado-taxo.jpg' },
    { productoNombre: 'Helado de Coco', file: path.join(PHOTOS, '05 copa payaso/P1146156.jpg'), key: 'rosinelda/productos/helado-coco.jpg' },
    { productoNombre: 'Helado de Chocolate', file: path.join(PHOTOS, '19 afogato/P1144877.jpg'), key: 'rosinelda/productos/helado-chocolate.jpg' },
    { productoNombre: 'Helado de Vainilla', file: path.join(PHOTOS, '10 copa frisky/P1145865.jpg'), key: 'rosinelda/productos/helado-vainilla.jpg' },
    { productoNombre: 'Helado de Naranjilla', file: path.join(PHOTOS, '08 duraznos con crema/P1146166.jpg'), key: 'rosinelda/productos/helado-naranjilla.jpg' },
    { productoNombre: 'Helado de Guanábana', file: path.join(PHOTOS, '17 waffles/P1145909.jpg'), key: 'rosinelda/productos/helado-guanabana.jpg' },
    { productoNombre: 'Cono Waffle Artesanal', file: path.join(PHOTOS, '16 crepes/P1146006.jpg'), key: 'rosinelda/productos/cono-waffle.jpg' },
  ];

  for (const item of productPhotoMap) {
    if (!fs.existsSync(item.file)) {
      console.warn(`⚠️ Archivo no encontrado: ${item.file}`);
      continue;
    }
    const url = await uploadFile(item.file, item.key, 'image/jpeg');
    await db
      .update(productos)
      .set({ imagenUrl: url })
      .where(eq(productos.nombre, item.productoNombre));
    console.log(`✓ ${item.productoNombre} -> Blob OK`);
  }

  // 2. Artes para promociones
  const promoFiles = [
    path.join(ARTES, 'ARTES Rosinelda 1ra parte-01.jpg'),
    path.join(ARTES, 'ARTES Rosinelda 1ra parte-02.jpg'),
    path.join(ARTES, 'ARTES Rosinelda 1ra parte-03.jpg'),
  ];
  const allPromos = await db.select().from(promociones);
  for (let i = 0; i < allPromos.length; i++) {
    const f = promoFiles[i % promoFiles.length];
    if (!fs.existsSync(f)) continue;
    const url = await uploadFile(f, `rosinelda/promociones/promo-${i + 1}.jpg`, 'image/jpeg');
    await db
      .update(promociones)
      .set({ imagenUrl: url })
      .where(eq(promociones.id, allPromos[i].id));
    console.log(`✓ Promoción #${allPromos[i].id} -> Blob OK`);
  }

  // 3. Portada y video promocional en configuracion
  const portadaPath = path.join(ROOT, 'Copia de foto portada ROSINELDA v2.0-07.jpg');
  if (fs.existsSync(portadaPath)) {
    const heroImgUrl = await uploadFile(portadaPath, 'rosinelda/hero/portada.jpg', 'image/jpeg');
    await db
      .insert(configuracion)
      .values({ clave: 'hero_image_url', valor: heroImgUrl })
      .onConflictDoUpdate({ target: configuracion.clave, set: { valor: heroImgUrl } });
    console.log('✓ Portada Hero -> Blob OK');
  }

  const videoPath = path.join(ROOT, 'VIDEO PRODUCTOS/video individuales horizontal/copa amor.mp4');
  if (fs.existsSync(videoPath)) {
    const heroVideoUrl = await uploadFile(videoPath, 'rosinelda/hero/copa-amor.mp4', 'video/mp4');
    await db
      .insert(configuracion)
      .values({ clave: 'hero_video_url', valor: heroVideoUrl })
      .onConflictDoUpdate({ target: configuracion.clave, set: { valor: heroVideoUrl } });
    console.log('✓ Video promocional Hero -> Blob OK');
  }

  console.log('🎉 Todos los medios de La Rosinelda fueron subidos a Vercel Blob y guardados en Turso.');
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('❌ Error subiendo medios:', err);
    process.exit(1);
  });
