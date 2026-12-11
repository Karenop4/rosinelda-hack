import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/server/db/client';
import { categorias } from '@/server/db/schema';
import { requireRole } from '@/server/auth/guard';
import { AppError, handleApiError } from '@/server/lib/errors';

const patchCategoriaSchema = z.object({
  nombre: z.string().trim().min(2).max(80).optional(),
  tipo: z.enum(['sabor', 'cono', 'copa', 'topping', 'bebida', 'otro']).optional(),
  orden: z.number().int().min(0).optional(),
  activo: z.number().int().min(0).max(1).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireRole('admin');
    const { id } = await context.params;
    const catId = Number(id);
    if (!Number.isInteger(catId) || catId <= 0) {
      throw new AppError(400, 'INVALID_ID', 'ID de categoría inválido.');
    }

    const body = await request.json();
    const data = patchCategoriaSchema.parse(body);

    const [updated] = await db
      .update(categorias)
      .set(data)
      .where(eq(categorias.id, catId))
      .returning();

    if (!updated) {
      throw new AppError(404, 'NOT_FOUND', 'Categoría no encontrada.');
    }

    return NextResponse.json({ categoria: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
