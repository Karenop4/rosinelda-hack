import { NextResponse } from 'next/server';
import { get } from '@vercel/blob';

function isValidVercelBlobUrl(rawUrl: string | null): rawUrl is string {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl);
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname.endsWith('.blob.vercel-storage.com')
    );
  } catch {
    return false;
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const blobUrl = searchParams.get('url');

  if (!isValidVercelBlobUrl(blobUrl)) {
    return NextResponse.json({ error: 'URL inválida' }, { status: 400 });
  }

  try {
    const result = await get(blobUrl, { access: 'private' });
    if (!result || result.statusCode !== 200 || !result.stream) {
      return NextResponse.json({ error: 'Archivo no encontrado' }, { status: 404 });
    }

    const rawContentType = result.blob.contentType || 'application/octet-stream';
    const safeContentType = rawContentType.includes('svg')
      ? 'application/octet-stream'
      : rawContentType;

    return new NextResponse(result.stream, {
      status: 200,
      headers: {
        'Content-Type': safeContentType,
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'; sandbox",
        'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable',
        'CDN-Cache-Control': 'public, max-age=31536000, immutable',
        'Vercel-CDN-Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch (error) {
    console.error('[media] Error reading private blob:', error);
    return NextResponse.json({ error: 'No se pudo cargar el archivo' }, { status: 500 });
  }
}
