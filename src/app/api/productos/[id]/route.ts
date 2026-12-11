import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { db } from '@/server/db/client';
import { productos, recetas } from '@/server/db/schema';
import { requireRole } from '@/server/auth/guard';
import { AppError, handleApiError } from '@/server/lib/errors';

const patchProductoSchema = z.object({
  nombre: z.string().trim().min(2).max(120).optional(),
  descripcion: z.string().trim().max(500).optional(),
  precioCentavos: z.number().int().min(1).optional(),
  categoriaId: z.number().int().positive().optional(),
  imagenUrl: z.string().nullable().optional(),
  activo: z.number().int().min(0).max(1).optional(),
  destacado: z.number().int().min(0).max(1).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireRole('admin');
    const { id } = await context.params;
    const productoId = Number(id);
    if (!Number.isInteger(productoId) || productoId <= 0) {
      throw new AppError(400, 'INVALID_ID', 'ID de producto inválido.');
    }

    const body = await request.json();
    const data = patchProductoSchema.parse(body);

    // Regla 5.5: Un producto sin receta no se puede activar
    if (data.activo === 1) {
      const existingReceta = await db
        .select({ id: recetas.id })
        .from(recetas)
        .where(eq(recetas.productoId, productoId))
        .limit(1);

      if (existingReceta.length === 0) {
        throw new AppError(
          400,
          'RECIPE_REQUIRED',
          'No se puede activar un producto sin receta. Agrega al menos un insumo primero.',
        );
      }
    }

    const [updated] = await db
      .update(productos)
      .set({ ...data, updatedAt: new Date().toISOString() })
      .where(eq(productos.id, productoId))
      .returning();

    if (!updated) {
      throw new AppError(404, 'NOT_FOUND', 'Producto no encontrado.');
    }

    revalidatePath('/');
    revalidatePath('/menu');

    return NextResponse.json({ producto: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
