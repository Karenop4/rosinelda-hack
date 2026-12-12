import { NextResponse } from 'next/server';
import { and, eq, gte, lt, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/server/db/client';
import { ventas } from '@/server/db/schema';
import { requireUser } from '@/server/auth/guard';
import { handleApiError } from '@/server/lib/errors';
import { getGuayaquilRangeUtc } from '@/server/lib/time';

const rangoSchema = z.enum(['hoy', '7d', 'mes']).default('hoy');

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(request.url);
    const rango = rangoSchema.parse(searchParams.get('rango') || 'hoy');
    const { startUtc, endUtc } = getGuayaquilRangeUtc(rango);

    // Siempre usa user.userId de la sesión (ignora cualquier usuario_id enviado por el cliente)
    const [[resumen], [anuladasRow]] = await Promise.all([
      db
        .select({
          ventas: sql<number>`count(*)`,
          totalCentavos: sql<number>`coalesce(sum(${ventas.totalCentavos}), 0)`,
          efectivoCentavos: sql<number>`coalesce(sum(case when ${ventas.formaPago} = 'efectivo' then ${ventas.totalCentavos} end), 0)`,
          tarjetaCentavos: sql<number>`coalesce(sum(case when ${ventas.formaPago} = 'tarjeta' then ${ventas.totalCentavos} end), 0)`,
          transferenciaCentavos: sql<number>`coalesce(sum(case when ${ventas.formaPago} = 'transferencia' then ${ventas.totalCentavos} end), 0)`,
        })
        .from(ventas)
        .where(
          and(
            eq(ventas.usuarioId, user.userId),
            eq(ventas.estado, 'completada'),
            gte(ventas.createdAt, startUtc),
            lt(ventas.createdAt, endUtc),
          ),
        ),
      db
        .select({ anuladas: sql<number>`count(*)` })
        .from(ventas)
        .where(
          and(
            eq(ventas.usuarioId, user.userId),
            eq(ventas.estado, 'anulada'),
            gte(ventas.createdAt, startUtc),
            lt(ventas.createdAt, endUtc),
          ),
        ),
    ]);

    const count = Number(resumen?.ventas ?? 0);
    const totalCentavos = Number(resumen?.totalCentavos ?? 0);

    return NextResponse.json({
      rango,
      usuario: { id: user.userId, nombre: user.nombre, rol: user.rol },
      ventas: count,
      totalCentavos,
      efectivoCentavos: Number(resumen?.efectivoCentavos ?? 0),
      tarjetaCentavos: Number(resumen?.tarjetaCentavos ?? 0),
      transferenciaCentavos: Number(resumen?.transferenciaCentavos ?? 0),
      ticketPromedioCentavos: count > 0 ? Math.round(totalCentavos / count) : 0,
      anuladas: Number(anuladasRow?.anuladas ?? 0),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
