import { NextResponse } from 'next/server';
import { and, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/server/db/client';
import { insumos, movimientosInventario } from '@/server/db/schema';
import { requireRole } from '@/server/auth/guard';
import { AppError, handleApiError } from '@/server/lib/errors';
import {
  extractRequestMeta,
  registrarAuditoria,
} from '@/server/modules/auditoria/auditoria.service';

const ajusteSchema = z.object({
  cantidad: z
    .number()
    .int()
    .refine((n) => n !== 0, 'La cantidad de ajuste no puede ser 0.'),
  nota: z.string().trim().min(5, 'El motivo del ajuste es obligatorio (mín. 5 caracteres).').max(250),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const admin = await requireRole('admin');
    const { id } = await context.params;
    const insumoId = Number(id);
    if (!Number.isInteger(insumoId) || insumoId <= 0) {
      throw new AppError(400, 'INVALID_ID', 'ID de insumo inválido.');
    }

    const body = await request.json();
    const { cantidad, nota } = ajusteSchema.parse(body);

    const result = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(insumos)
        .where(eq(insumos.id, insumoId))
        .limit(1);

      if (!existing) {
        throw new AppError(404, 'NOT_FOUND', 'Insumo no encontrado.');
      }

      if (existing.stockActual + cantidad < 0) {
        throw new AppError(
          409,
          'NEGATIVE_STOCK',
          `El ajuste dejaría el stock negativo (stock actual: ${existing.stockActual} ${existing.unidad}).`,
        );
      }

      const [updated] = await tx
        .update(insumos)
        .set({
          stockActual: sql`${insumos.stockActual} + ${cantidad}`,
        })
        .where(
          and(
            eq(insumos.id, insumoId),
            sql`${insumos.stockActual} + ${cantidad} >= 0`,
          ),
        )
        .returning();

      if (!updated) {
        throw new AppError(409, 'NEGATIVE_STOCK', 'No hay stock suficiente para ese ajuste.');
      }

      const [mov] = await tx
        .insert(movimientosInventario)
        .values({
          insumoId,
          tipo: 'ajuste',
          cantidad,
          stockResultante: updated.stockActual,
          usuarioId: admin.userId,
          nota,
        })
        .returning();

      await registrarAuditoria(tx, {
        entidad: 'insumos',
        entidadId: insumoId,
        accion: 'ajuste_stock',
        actor: admin,
        antes: { stockActual: existing.stockActual },
        despues: { stockActual: updated.stockActual, cantidad },
        motivo: nota,
        meta: extractRequestMeta(request),
      });

      return { insumo: updated, movimiento: mov };
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
