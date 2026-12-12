import { NextResponse } from 'next/server';
import { and, desc, eq, gte, like, lte, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/server/db/client';
import { clientes, facturas, usuarios, ventas } from '@/server/db/schema';
import { requireUser } from '@/server/auth/guard';
import { handleApiError } from '@/server/lib/errors';

const querySchema = z.object({
  q: z.string().trim().max(100).optional(),
  estado: z.enum(['emitida', 'anulada']).optional(),
  desde: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  hasta: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  mias: z.enum(['true', 'false']).optional(),
  cajero_id: z.coerce.number().int().positive().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(5).max(50).optional(),
  limit: z.coerce.number().int().min(5).max(50).optional(),
});

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(request.url);
    const rawParams = Object.fromEntries(
      Array.from(searchParams.entries()).filter(([, v]) => v !== ''),
    );
    const parsed = querySchema.parse(rawParams);
    const page = parsed.page;
    const pageSize = parsed.limit ?? parsed.pageSize ?? 10;

    const conditions = [];
    if (parsed.q) {
      conditions.push(
        or(
          like(facturas.numero, `%${parsed.q}%`),
          like(clientes.nombre, `%${parsed.q}%`),
          like(clientes.identificacion, `%${parsed.q}%`),
        ),
      );
    }
    if (parsed.estado) {
      conditions.push(eq(facturas.estado, parsed.estado));
    }
    if (parsed.desde) {
      conditions.push(gte(facturas.createdAt, `${parsed.desde}T00:00:00.000Z`));
    }
    if (parsed.hasta) {
      conditions.push(lte(facturas.createdAt, `${parsed.hasta}T23:59:59.999Z`));
    }
    if (parsed.mias === 'true') {
      conditions.push(eq(ventas.usuarioId, user.userId));
    } else if (parsed.cajero_id && user.rol === 'admin') {
      conditions.push(eq(ventas.usuarioId, parsed.cajero_id));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [[countRow], rows] = await Promise.all([
      db
        .select({ total: sql<number>`count(*)` })
        .from(facturas)
        .innerJoin(clientes, eq(facturas.clienteId, clientes.id))
        .innerJoin(ventas, eq(facturas.ventaId, ventas.id))
        .where(whereClause),
      db
        .select({
          id: facturas.id,
          ventaId: facturas.ventaId,
          numero: facturas.numero,
          secuencial: facturas.secuencial,
          subtotalCentavos: facturas.subtotalCentavos,
          descuentoCentavos: facturas.descuentoCentavos,
          ivaCentavos: facturas.ivaCentavos,
          totalCentavos: facturas.totalCentavos,
          formaPago: facturas.formaPago,
          estado: facturas.estado,
          motivoAnulacion: facturas.motivoAnulacion,
          createdAt: facturas.createdAt,
          clienteNombre: clientes.nombre,
          clienteIdentificacion: clientes.identificacion,
          cajeroId: usuarios.id,
          cajeroNombre: usuarios.nombre,
        })
        .from(facturas)
        .innerJoin(clientes, eq(facturas.clienteId, clientes.id))
        .innerJoin(ventas, eq(facturas.ventaId, ventas.id))
        .innerJoin(usuarios, eq(ventas.usuarioId, usuarios.id))
        .where(whereClause)
        .orderBy(desc(facturas.secuencial))
        .limit(pageSize)
        .offset((page - 1) * pageSize),
    ]);

    const total = Number(countRow?.total ?? 0);
    const totalPages = Math.max(1, Math.ceil(total / pageSize));

    return NextResponse.json({
      facturas: rows.map((r) => ({
        ...r,
        cajero: { id: r.cajeroId, nombre: r.cajeroNombre },
      })),
      pagination: { page, pageSize, total, totalPages },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
