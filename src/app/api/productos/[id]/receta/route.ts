import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/server/db/client';
import { insumos, productos, recetas } from '@/server/db/schema';
import { requireRole, requireUser } from '@/server/auth/guard';
import { AppError, handleApiError } from '@/server/lib/errors';
import {
  extractRequestMeta,
  registrarAuditoria,
} from '@/server/modules/auditoria/auditoria.service';

const putRecetaSchema = z.object({
  items: z.array(
    z.object({
      insumoId: z.number().int().positive(),
      cantidad: z.number().int().positive(),
    }).strict(),
  ),
}).strict();

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireUser();
    const { id } = await context.params;
    const productoId = Number(id);
    if (!Number.isInteger(productoId) || productoId <= 0) {
      throw new AppError(400, 'INVALID_ID', 'ID de producto inválido.');
    }

    const rows = await db
      .select({
        id: recetas.id,
        insumoId: recetas.insumoId,
        cantidad: recetas.cantidad,
        insumoNombre: insumos.nombre,
        unidad: insumos.unidad,
        stockActual: insumos.stockActual,
      })
      .from(recetas)
      .innerJoin(insumos, eq(recetas.insumoId, insumos.id))
      .where(eq(recetas.productoId, productoId));

    return NextResponse.json({ receta: rows });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const admin = await requireRole('admin');
    const { id } = await context.params;
    const productoId = Number(id);
    if (!Number.isInteger(productoId) || productoId <= 0) {
      throw new AppError(400, 'INVALID_ID', 'ID de producto inválido.');
    }

    const body = await request.json();
    const { items } = putRecetaSchema.parse(body);
    const meta = extractRequestMeta(request);

    const [prod] = await db
      .select()
      .from(productos)
      .where(eq(productos.id, productoId))
      .limit(1);

    if (!prod) {
      throw new AppError(404, 'NOT_FOUND', 'Producto no encontrado.');
    }

    if (prod.activo === 1 && items.length === 0) {
      throw new AppError(
        400,
        'RECIPE_REQUIRED',
        'Un producto activo debe tener al menos un insumo en su receta.',
      );
    }

    // Deduplicar por insumoId
    const dedup = new Map<number, number>();
    for (const item of items) {
      dedup.set(item.insumoId, (dedup.get(item.insumoId) ?? 0) + item.cantidad);
    }

    const nuevasLineas = Array.from(dedup.entries()).map(([insumoId, cantidad]) => ({
      productoId,
      insumoId,
      cantidad,
    }));

    await db.transaction(async (tx) => {
      const antes = await tx
        .select({ insumoId: recetas.insumoId, cantidad: recetas.cantidad })
        .from(recetas)
        .where(eq(recetas.productoId, productoId));

      await tx.delete(recetas).where(eq(recetas.productoId, productoId));
      if (nuevasLineas.length > 0) {
        await tx.insert(recetas).values(nuevasLineas);
      }

      await registrarAuditoria(tx, {
        entidad: 'recetas',
        entidadId: productoId,
        accion: 'editar',
        actor: admin,
        antes: { productoId, items: antes },
        despues: {
          productoId,
          items: nuevasLineas.map(({ insumoId, cantidad }) => ({ insumoId, cantidad })),
        },
        meta,
      });
    });

    return NextResponse.json({ ok: true, count: dedup.size });
  } catch (error) {
    return handleApiError(error);
  }
}
