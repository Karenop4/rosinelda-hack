import { NextResponse } from 'next/server';
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { requireRole } from '@/server/auth/guard';
import { handleApiError } from '@/server/lib/errors';

export async function POST(request: Request) {
  try {
    await requireRole('admin');
    const body = (await request.json()) as HandleUploadBody;

    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async () => ({
        allowedContentTypes: [
          'video/mp4',
          'video/webm',
          'image/jpeg',
          'image/png',
          'image/webp',
        ],
        maximumSizeInBytes: 30 * 1024 * 1024, // 30 MB
        addRandomSuffix: true,
      }),
      onUploadCompleted: async () => {
        // Completado en Vercel Blob
      },
    });

    return NextResponse.json(jsonResponse);
  } catch (error) {
    return handleApiError(error);
  }
}
