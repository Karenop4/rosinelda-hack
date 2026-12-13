import { NextResponse } from 'next/server';
import { get } from '@vercel/blob';

function isAllowedBlobUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return null;
    if (!parsed.hostname.endsWith('.blob.vercel-storage.com')) return null;
    if (!parsed.pathname.startsWith('/rosinelda/')) return null;
    if (parsed.pathname.includes('..')) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawUrl = searchParams.get('url');

  if (!rawUrl) {
    return NextResponse.json(
      { error: { code: 'INVALID_URL', message: 'Falta el parámetro url.' } },
      { status: 400 },
    );
  }

  const safeUrl = isAllowedBlobUrl(rawUrl);
  if (!safeUrl) {
    return NextResponse.json(
      {
        error: {
          code: 'FORBIDDEN_URL',
          message: 'Solo se permiten archivos del almacenamiento oficial de La Rosinelda.',
        },
      },
      { status: 403 },
    );
  }

  try {
    const result = await get(safeUrl.toString(), { access: 'private' });
    if (!result || result.statusCode !== 200 || !result.stream) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Archivo no encontrado.' } },
        { status: 404 },
      );
    }

    return new NextResponse(result.stream, {
      status: 200,
      headers: {
        'Content-Type': result.blob.contentType || 'application/octet-stream',
        'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable',
        'CDN-Cache-Control': 'public, max-age=31536000, immutable',
        'Vercel-CDN-Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch (error) {
    console.error('[media] Error reading private blob:', error);
    return NextResponse.json(
      { error: { code: 'MEDIA_ERROR', message: 'No se pudo cargar el archivo.' } },
      { status: 500 },
    );
  }
}
