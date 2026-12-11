import { NextResponse } from 'next/server';
import { and, desc, eq, gte, lte } from 'drizzle-orm';
import { db } from '@/server/db/client';
import { promociones } from '@/server/db/schema';
import { getGuayaquilDayRangeUtc } from '@/server/lib/time';
import { handleApiError } from '@/server/lib/errors';

export async function GET() {
  try {
    const { dateLabel } = getGuayaquilDayRangeUtc();
    const list = await db
      .select()
      .from(promociones)
      .where(
        and(
          eq(promociones.activa, 1),
          lte(promociones.fechaInicio, dateLabel),
          gte(promociones.fechaFin, dateLabel),
        ),
      )
      .orderBy(desc(promociones.createdAt));

    return NextResponse.json({ promociones: list });
  } catch (error) {
    return handleApiError(error);
  }
}
