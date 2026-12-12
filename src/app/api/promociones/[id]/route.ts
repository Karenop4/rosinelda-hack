import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { db } from '@/server/db/client';
import { promociones } from '@/server/db/schema';
import { requireRole } from '@/server/auth/guard';
import { AppError, handleApiError } from '@/server/lib/errors';
import {
  extractRequestMeta,
  registrarAuditoria,
} from '@/server/modules/auditoria/auditoria.service';

const patchPromoSchema = z.object({
  titulo: z.string().trim().min(3).max(140).optional(),
  descripcion: z.string().trim().min(5).max(500).optional(),
  imagenUrl: z.string().nullable().optional(),
  productoId: z.number().int().positive().nullable().optional(),
  tipoDescuento: z.enum(['porcentaje', 'monto', 'ninguno']).optional(),
  valorDescuento: z.number().int().min(0).optional(),
  fechaInicio: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  fechaFin: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  activa: z.number().int().min(0).max(1).optional(),
}).strict();

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const admin = await requireRole('admin');
    const { id } = await context.params;
    const promoId = Number(id);
    if (!Number.isInteger(promoId) || promoId <= 0) {
      throw new AppError(400, 'INVALID_ID', 'ID de promoción inválido.');
    }

    const body = await request.json();
    const data = patchPromoSchema.parse(body);
    const meta = extractRequestMeta(request);

    const updated = await db.transaction(async (tx) => {
      const [before] = await tx
        .select()
        .from(promociones)
        .where(eq(promociones.id, promoId))
        .limit(1);

      if (!before) {
        throw new AppError(404, 'NOT_FOUND', 'Promoción no encontrada.');
      }

      const [row] = await tx
        .update(promociones)
        .set(data)
        .where(eq(promociones.id, promoId))
        .returning();

      await registrarAuditoria(tx, {
        entidad: 'promociones',
        entidadId: row.id,
        accion: data.activa === 0 && before.activa === 1 ? 'desactivar' : 'editar',
        actor: admin,
        antes: before,
        despues: row,
        meta,
      });

      return row;
    });

    revalidatePath('/');
    revalidatePath('/promociones');

    return NextResponse.json({ promocion: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
