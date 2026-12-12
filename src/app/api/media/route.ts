import { NextResponse } from 'next/server';
import { get } from '@vercel/blob';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const blobUrl = searchParams.get('url');

  if (!blobUrl || !blobUrl.includes('.blob.vercel-storage.com/')) {
    return NextResponse.json({ error: 'URL inválida' }, { status: 400 });
  }

  try {
    const result = await get(blobUrl, { access: 'private' });
    if (!result || result.statusCode !== 200 || !result.stream) {
      return NextResponse.json({ error: 'Archivo no encontrado' }, { status: 404 });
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
    return NextResponse.json({ error: 'No se pudo cargar el archivo' }, { status: 500 });
  }
}
