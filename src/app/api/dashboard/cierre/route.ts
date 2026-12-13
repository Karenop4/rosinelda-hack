import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/server/db/client';
import { configuracion } from '@/server/db/schema';
import { requireRole, requireUser } from '@/server/auth/guard';
import { handleApiError } from '@/server/lib/errors';
import { getGuayaquilDayRangeUtc } from '@/server/lib/time';

const cierreSchema = z.object({
  accion: z.enum(['cerrar', 'reabrir']),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { accion } = cierreSchema.parse(body);

    if (accion === 'reabrir') {
      await requireRole('admin');
    } else {
      await requireUser();
    }

    const { dateLabel } = getGuayaquilDayRangeUtc();
    const valor = accion === 'cerrar' ? dateLabel : '';

    await db
      .insert(configuracion)
      .values({ clave: 'caja_cerrada_fecha', valor })
      .onConflictDoUpdate({
        target: configuracion.clave,
        set: { valor },
      });

    return NextResponse.json({
      ok: true,
      cajaCerradaHoy: accion === 'cerrar',
      fecha: dateLabel,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
