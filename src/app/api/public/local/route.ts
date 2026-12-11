import { NextResponse } from 'next/server';
import { and, desc, eq, gte, sql } from 'drizzle-orm';
import { db } from '@/server/db/client';
import {
  categorias,
  configuracion,
  productos,
  ventaDetalle,
  ventas,
} from '@/server/db/schema';
import { handleApiError } from '@/server/lib/errors';

export async function GET() {
  try {
    const cfgRows = await db.select().from(configuracion);
    const local: Record<string, string> = {};
    for (const r of cfgRows) local[r.clave] = r.valor;

    const sevenDaysAgo = new Date(Date.now() - 7 * 86400000).toISOString();
    const [heladoDelDia] = await db
      .select({
        id: productos.id,
        nombre: productos.nombre,
        descripcion: productos.descripcion,
        precioCentavos: productos.precioCentavos,
        imagenUrl: productos.imagenUrl,
        unidades: sql<number>`sum(${ventaDetalle.cantidad})`,
      })
      .from(ventaDetalle)
      .innerJoin(ventas, eq(ventaDetalle.ventaId, ventas.id))
      .innerJoin(productos, eq(ventaDetalle.productoId, productos.id))
      .innerJoin(categorias, eq(productos.categoriaId, categorias.id))
      .where(
        and(
          eq(ventas.estado, 'completada'),
          gte(ventas.createdAt, sevenDaysAgo),
          eq(categorias.tipo, 'sabor'),
          eq(productos.activo, 1),
        ),
      )
      .groupBy(productos.id)
      .orderBy(desc(sql`sum(${ventaDetalle.cantidad})`))
      .limit(1);

    return NextResponse.json({
      local,
      heladoDelDia: heladoDelDia ?? null,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
