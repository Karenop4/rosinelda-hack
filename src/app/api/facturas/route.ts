import { NextResponse } from 'next/server';
import { and, desc, eq, gte, like, lte, or, sql } from 'drizzle-orm';
import { db } from '@/server/db/client';
import { clientes, facturas } from '@/server/db/schema';
import { requireUser } from '@/server/auth/guard';
import { handleApiError } from '@/server/lib/errors';

export async function GET(request: Request) {
  try {
    await requireUser();
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q')?.trim();
    const estado = searchParams.get('estado');
    const desde = searchParams.get('desde')?.trim();
    const hasta = searchParams.get('hasta')?.trim();
    const page = Math.max(1, Number(searchParams.get('page') || '1') || 1);
    const pageSize = Math.min(50, Math.max(5, Number(searchParams.get('pageSize') || '10') || 10));

    const conditions = [];
    if (q) {
      conditions.push(
        or(
          like(facturas.numero, `%${q}%`),
          like(clientes.nombre, `%${q}%`),
          like(clientes.identificacion, `%${q}%`),
        ),
      );
    }
    if (estado === 'emitida' || estado === 'anulada') {
      conditions.push(eq(facturas.estado, estado));
    }
    if (desde) {
      conditions.push(gte(facturas.createdAt, `${desde}T00:00:00.000Z`));
    }
    if (hasta) {
      conditions.push(lte(facturas.createdAt, `${hasta}T23:59:59.999Z`));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [countRow] = await db
      .select({ total: sql<number>`count(*)` })
      .from(facturas)
      .innerJoin(clientes, eq(facturas.clienteId, clientes.id))
      .where(whereClause);

    const total = Number(countRow?.total ?? 0);
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const offset = (page - 1) * pageSize;

    const rows = await db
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
      })
      .from(facturas)
      .innerJoin(clientes, eq(facturas.clienteId, clientes.id))
      .where(whereClause)
      .orderBy(desc(facturas.secuencial))
      .limit(pageSize)
      .offset(offset);

    return NextResponse.json({
      facturas: rows,
      pagination: { page, pageSize, total, totalPages },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
