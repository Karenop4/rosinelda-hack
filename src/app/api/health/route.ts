import { NextResponse } from 'next/server';
import { libsqlClient } from '@/server/db/client';

export async function GET() {
  try {
    const start = Date.now();
    const result = await libsqlClient.execute('SELECT 1 AS ok');
    const latencyMs = Date.now() - start;

    return NextResponse.json({
      status: 'ok',
      database: result.rows[0]?.ok === 1 ? 'connected' : 'unexpected',
      latencyMs,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('[health] Database check failed:', error);
    return NextResponse.json(
      {
        error: {
          code: 'DB_UNAVAILABLE',
          message: 'No se pudo conectar con la base de datos Turso.',
        },
      },
      { status: 503 },
    );
  }
}
