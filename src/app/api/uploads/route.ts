import { NextResponse } from 'next/server';
import { put } from '@vercel/blob';
import { requireRole } from '@/server/auth/guard';
import { AppError, handleApiError } from '@/server/lib/errors';

const MAX_FILE_BYTES = 4 * 1024 * 1024; // 4 MB
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function detectImageMagic(buf: Uint8Array): 'image/jpeg' | 'image/png' | 'image/webp' | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'image/png';
  }
  // WebP: RIFF....WEBP
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return 'image/webp';
  }
  return null;
}

export async function POST(request: Request) {
  try {
    await requireRole('admin');

    const formData = await request.formData();
    const file = formData.get('file');

    if (!(file instanceof File)) {
      throw new AppError(400, 'MISSING_FILE', 'Debes adjuntar un archivo de imagen.');
    }

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      throw new AppError(
        400,
        'INVALID_FILE_TYPE',
        'Solo se permiten imágenes JPG, PNG o WebP (SVG no permitido por seguridad).',
      );
    }

    if (file.size === 0 || file.size > MAX_FILE_BYTES) {
      throw new AppError(
        400,
        'FILE_TOO_LARGE',
        'La imagen debe pesar más de 0 bytes y máximo 4 MB.',
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    const detectedMime = detectImageMagic(bytes);
    if (!detectedMime || detectedMime !== file.type) {
      throw new AppError(
        400,
        'INVALID_FILE_SIGNATURE',
        'El contenido del archivo no coincide con una imagen JPG, PNG o WebP válida.',
      );
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
    const blob = await put(`rosinelda/${Date.now()}-${safeName}`, arrayBuffer, {
      access: 'private',
      contentType: detectedMime,
    });

    return NextResponse.json(
      { url: `/api/media?url=${encodeURIComponent(blob.url)}` },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
