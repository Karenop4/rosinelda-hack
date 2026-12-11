import { NextResponse } from 'next/server';
import { and, desc, eq, gte, lte } from 'drizzle-orm';
import { db } from '@/server/db/client';
import { insumos, movimientosInventario, usuarios } from '@/server/db/schema';
import { requireUser } from '@/server/auth/guard';
import { handleApiError } from '@/server/lib/errors';

export async function GET(request: Request) {
  try {
    await requireUser();
    const { searchParams } = new URL(request.url);
    const insumoIdParam = searchParams.get('insumoId');
    const tipoParam = searchParams.get('tipo');
    const desde = searchParams.get('desde');
    const hasta = searchParams.get('hasta');

    const conditions = [];
    if (insumoIdParam && Number.isInteger(Number(insumoIdParam))) {
      conditions.push(eq(movimientosInventario.insumoId, Number(insumoIdParam)));
    }
    if (
      tipoParam &&
      ['ingreso', 'salida_venta', 'devolucion_anulacion', 'ajuste'].includes(tipoParam)
    ) {
      conditions.push(
        eq(
          movimientosInventario.tipo,
          tipoParam as 'ingreso' | 'salida_venta' | 'devolucion_anulacion' | 'ajuste',
        ),
      );
    }
    if (desde) {
      conditions.push(gte(movimientosInventario.createdAt, desde));
    }
    if (hasta) {
      conditions.push(lte(movimientosInventario.createdAt, `${hasta}T23:59:59.999Z`));
    }

    const rows = await db
      .select({
        id: movimientosInventario.id,
        insumoId: movimientosInventario.insumoId,
        insumoNombre: insumos.nombre,
        unidad: insumos.unidad,
        tipo: movimientosInventario.tipo,
        cantidad: movimientosInventario.cantidad,
        stockResultante: movimientosInventario.stockResultante,
        ventaId: movimientosInventario.ventaId,
        facturaId: movimientosInventario.facturaId,
        usuarioNombre: usuarios.nombre,
        nota: movimientosInventario.nota,
        createdAt: movimientosInventario.createdAt,
      })
      .from(movimientosInventario)
      .innerJoin(insumos, eq(movimientosInventario.insumoId, insumos.id))
      .innerJoin(usuarios, eq(movimientosInventario.usuarioId, usuarios.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(movimientosInventario.createdAt), desc(movimientosInventario.id))
      .limit(150);

    return NextResponse.json({ movimientos: rows });
  } catch (error) {
    return handleApiError(error);
  }
}
