import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/server/db/client';
import { insumos } from '@/server/db/schema';
import { requireRole } from '@/server/auth/guard';
import { AppError, handleApiError } from '@/server/lib/errors';

const patchInsumoSchema = z.object({
  nombre: z.string().trim().min(2).max(120).optional(),
  unidad: z.enum(['g', 'ml', 'unidad']).optional(),
  stockMinimo: z.number().int().min(0).optional(),
  costoUnitarioCentavos: z.number().int().min(0).nullable().optional(),
  activo: z.number().int().min(0).max(1).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireRole('admin');
    const { id } = await context.params;
    const insumoId = Number(id);
    if (!Number.isInteger(insumoId) || insumoId <= 0) {
      throw new AppError(400, 'INVALID_ID', 'ID de insumo inválido.');
    }

    const body = await request.json();
    const data = patchInsumoSchema.parse(body);

    const [updated] = await db
      .update(insumos)
      .set(data)
      .where(eq(insumos.id, insumoId))
      .returning();

    if (!updated) {
      throw new AppError(404, 'NOT_FOUND', 'Insumo no encontrado.');
    }

    return NextResponse.json({ insumo: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
