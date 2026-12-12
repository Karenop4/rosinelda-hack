import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/server/db/client';
import { categorias } from '@/server/db/schema';
import { requireRole } from '@/server/auth/guard';
import { AppError, handleApiError } from '@/server/lib/errors';
import {
  extractRequestMeta,
  registrarAuditoria,
} from '@/server/modules/auditoria/auditoria.service';

const patchCategoriaSchema = z.object({
  nombre: z.string().trim().min(2).max(80).optional(),
  tipo: z.enum(['sabor', 'cono', 'copa', 'topping', 'bebida', 'otro']).optional(),
  orden: z.number().int().min(0).optional(),
  activo: z.number().int().min(0).max(1).optional(),
}).strict();

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const admin = await requireRole('admin');
    const { id } = await context.params;
    const catId = Number(id);
    if (!Number.isInteger(catId) || catId <= 0) {
      throw new AppError(400, 'INVALID_ID', 'ID de categoría inválido.');
    }

    const body = await request.json();
    const data = patchCategoriaSchema.parse(body);
    const meta = extractRequestMeta(request);

    const updated = await db.transaction(async (tx) => {
      const [before] = await tx
        .select()
        .from(categorias)
        .where(eq(categorias.id, catId))
        .limit(1);

      if (!before) {
        throw new AppError(404, 'NOT_FOUND', 'Categoría no encontrada.');
      }

      const [row] = await tx
        .update(categorias)
        .set(data)
        .where(eq(categorias.id, catId))
        .returning();

      await registrarAuditoria(tx, {
        entidad: 'categorias',
        entidadId: row.id,
        accion: data.activo === 0 && before.activo === 1 ? 'desactivar' : 'editar',
        actor: admin,
        antes: before,
        despues: row,
        meta,
      });

      return row;
    });

    return NextResponse.json({ categoria: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
