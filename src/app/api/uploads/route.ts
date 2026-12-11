import { NextResponse } from 'next/server';
import { put } from '@vercel/blob';
import { requireRole } from '@/server/auth/guard';
import { AppError, handleApiError } from '@/server/lib/errors';

const MAX_FILE_BYTES = 4 * 1024 * 1024; // 4 MB

export async function POST(request: Request) {
  try {
    await requireRole('admin');

    const formData = await request.formData();
    const file = formData.get('file');

    if (!(file instanceof File)) {
      throw new AppError(400, 'MISSING_FILE', 'Debes adjuntar un archivo de imagen.');
    }

    if (!file.type.startsWith('image/')) {
      throw new AppError(
        400,
        'INVALID_FILE_TYPE',
        'Solo se permiten archivos de imagen (JPG, PNG, WebP, SVG).',
      );
    }

    if (file.size > MAX_FILE_BYTES) {
      throw new AppError(
        400,
        'FILE_TOO_LARGE',
        'La imagen supera el límite máximo permitido de 4 MB.',
      );
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const blob = await put(`rosinelda/${Date.now()}-${safeName}`, file, {
      access: 'private',
    });

    return NextResponse.json(
      { url: `/api/media?url=${encodeURIComponent(blob.url)}` },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
