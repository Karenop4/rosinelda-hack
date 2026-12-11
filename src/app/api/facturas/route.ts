import { NextResponse } from 'next/server';
import { and, desc, eq, like, or } from 'drizzle-orm';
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
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(facturas.secuencial))
      .limit(150);

    return NextResponse.json({ facturas: rows });
  } catch (error) {
    return handleApiError(error);
  }
}
