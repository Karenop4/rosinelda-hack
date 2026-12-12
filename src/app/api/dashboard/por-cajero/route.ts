import { NextResponse } from 'next/server';
import { and, desc, eq, gte, lt, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/server/db/client';
import { usuarios, ventas } from '@/server/db/schema';
import { requireRole } from '@/server/auth/guard';
import { handleApiError } from '@/server/lib/errors';
import { getGuayaquilRangeUtc } from '@/server/lib/time';

const rangoSchema = z.enum(['hoy', '7d', 'mes']).default('hoy');

export async function GET(request: Request) {
  try {
    await requireRole('admin');
    const { searchParams } = new URL(request.url);
    const rango = rangoSchema.parse(searchParams.get('rango') || 'hoy');
    const { startUtc, endUtc } = getGuayaquilRangeUtc(rango);

    const [completadasRows, anuladasRows] = await Promise.all([
      db
        .select({
          id: usuarios.id,
          nombre: usuarios.nombre,
          rol: usuarios.rol,
          ventas: sql<number>`count(${ventas.id})`,
          totalCentavos: sql<number>`coalesce(sum(${ventas.totalCentavos}), 0)`,
          efectivoCentavos: sql<number>`coalesce(sum(case when ${ventas.formaPago} = 'efectivo' then ${ventas.totalCentavos} end), 0)`,
          tarjetaCentavos: sql<number>`coalesce(sum(case when ${ventas.formaPago} = 'tarjeta' then ${ventas.totalCentavos} end), 0)`,
          transferenciaCentavos: sql<number>`coalesce(sum(case when ${ventas.formaPago} = 'transferencia' then ${ventas.totalCentavos} end), 0)`,
        })
        .from(usuarios)
        .leftJoin(
          ventas,
          and(
            eq(ventas.usuarioId, usuarios.id),
            eq(ventas.estado, 'completada'),
            gte(ventas.createdAt, startUtc),
            lt(ventas.createdAt, endUtc),
          ),
        )
        .where(
          sql`(${usuarios.activo} = 1 AND ${usuarios.rol} = 'cajero') OR ${usuarios.id} IN (
            SELECT ${ventas.usuarioId} FROM ${ventas}
            WHERE ${ventas.estado} = 'completada'
              AND ${ventas.createdAt} >= ${startUtc}
              AND ${ventas.createdAt} < ${endUtc}
          )`,
        )
        .groupBy(usuarios.id)
        .orderBy(desc(sql`coalesce(sum(${ventas.totalCentavos}), 0)`)),
      db
        .select({
          usuarioId: ventas.usuarioId,
          anuladas: sql<number>`count(*)`,
        })
        .from(ventas)
        .where(
          and(
            eq(ventas.estado, 'anulada'),
            gte(ventas.createdAt, startUtc),
            lt(ventas.createdAt, endUtc),
          ),
        )
        .groupBy(ventas.usuarioId),
    ]);

    const anuladasMap = new Map(anuladasRows.map((r) => [r.usuarioId, Number(r.anuladas)]));

    const cajeros = completadasRows.map((r) => {
      const count = Number(r.ventas);
      const totalCentavos = Number(r.totalCentavos);
      return {
        id: r.id,
        nombre: r.nombre,
        rol: r.rol,
        ventas: count,
        totalCentavos,
        efectivoCentavos: Number(r.efectivoCentavos),
        tarjetaCentavos: Number(r.tarjetaCentavos),
        transferenciaCentavos: Number(r.transferenciaCentavos),
        ticketPromedioCentavos: count > 0 ? Math.round(totalCentavos / count) : 0,
        anuladas: anuladasMap.get(r.id) ?? 0,
      };
    });

    const totales = cajeros.reduce(
      (acc, c) => ({
        ventas: acc.ventas + c.ventas,
        totalCentavos: acc.totalCentavos + c.totalCentavos,
        efectivoCentavos: acc.efectivoCentavos + c.efectivoCentavos,
        tarjetaCentavos: acc.tarjetaCentavos + c.tarjetaCentavos,
        transferenciaCentavos: acc.transferenciaCentavos + c.transferenciaCentavos,
        anuladas: acc.anuladas + c.anuladas,
      }),
      {
        ventas: 0,
        totalCentavos: 0,
        efectivoCentavos: 0,
        tarjetaCentavos: 0,
        transferenciaCentavos: 0,
        anuladas: 0,
      },
    );

    return NextResponse.json({
      rango,
      cajeros,
      totales: {
        ...totales,
        ticketPromedioCentavos:
          totales.ventas > 0 ? Math.round(totales.totalCentavos / totales.ventas) : 0,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
