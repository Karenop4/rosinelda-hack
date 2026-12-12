import fs from 'node:fs';
import path from 'node:path';
import { put } from '@vercel/blob';
import { db } from '../src/server/db/client';
import { configuracion } from '../src/server/db/schema';

async function main() {
  const inputPath = process.argv[2];
  if (!inputPath) {
    console.error(
      'Uso: pnpm exec tsx --env-file=.env.local scripts/upload-video.ts "./Rosinelda /VIDEO PRODUCTOS/video individuales horizontal/copa rosinelda.mp4"',
    );
    process.exit(1);
  }

  const resolved = path.resolve(inputPath);
  if (!fs.existsSync(resolved)) {
    console.error(`Archivo no encontrado: ${resolved}`);
    process.exit(1);
  }

  const safeName = path.basename(resolved).replace(/[^a-zA-Z0-9._-]/g, '_');
  console.log(`🎬 Subiendo ${safeName} a Vercel Blob...`);

  const buf = fs.readFileSync(resolved);
  const blob = await put(`rosinelda/videos/${safeName}`, buf, {
    access: 'private',
    contentType: 'video/mp4',
    allowOverwrite: true,
  });

  const mediaUrl = `/api/media?url=${encodeURIComponent(blob.url)}`;
  await db
    .insert(configuracion)
    .values({ clave: 'hero_video_url', valor: mediaUrl })
    .onConflictDoUpdate({
      target: configuracion.clave,
      set: { valor: mediaUrl },
    });

  console.log(`✅ Video actualizado en Turso (hero_video_url): ${mediaUrl}`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('❌ Error subiendo video:', err);
    process.exit(1);
  });
