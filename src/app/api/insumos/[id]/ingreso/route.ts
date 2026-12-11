import { NextResponse } from 'next/server';
import { eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/server/db/client';
import { insumos, movimientosInventario } from '@/server/db/schema';
import { requireRole } from '@/server/auth/guard';
import { AppError, handleApiError } from '@/server/lib/errors';

const ingresoSchema = z.object({
  cantidad: z.number().int().positive('La cantidad a ingresar debe ser mayor a 0.'),
  nota: z.string().trim().min(2, 'Indica el proveedor o nota del ingreso.').max(250),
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
    const { cantidad, nota } = ingresoSchema.parse(body);

    const result = await db.transaction(async (tx) => {
      const [updated] = await tx
        .update(insumos)
        .set({
          stockActual: sql`${insumos.stockActual} + ${cantidad}`,
        })
        .where(eq(insumos.id, insumoId))
        .returning();

      if (!updated) {
        throw new AppError(404, 'NOT_FOUND', 'Insumo no encontrado.');
      }

      const [mov] = await tx
        .insert(movimientosInventario)
        .values({
          insumoId,
          tipo: 'ingreso',
          cantidad,
          stockResultante: updated.stockActual,
          usuarioId: admin.userId,
          nota,
        })
        .returning();

      return { insumo: updated, movimiento: mov };
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
