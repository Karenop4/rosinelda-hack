import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/server/db/client';
import { insumos } from '@/server/db/schema';
import { requireRole } from '@/server/auth/guard';
import { AppError, handleApiError } from '@/server/lib/errors';
import {
  extractRequestMeta,
  registrarAuditoria,
} from '@/server/modules/auditoria/auditoria.service';

const patchInsumoSchema = z.object({
  nombre: z.string().trim().min(2).max(120).optional(),
  unidad: z.enum(['g', 'ml', 'unidad']).optional(),
  stockMinimo: z.number().int().min(0).optional(),
  costoUnitarioCentavos: z.number().int().min(0).nullable().optional(),
  activo: z.number().int().min(0).max(1).optional(),
}).strict();

export async function PATCH(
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
    const data = patchInsumoSchema.parse(body);
    const meta = extractRequestMeta(request);

    const updated = await db.transaction(async (tx) => {
      const [before] = await tx
        .select()
        .from(insumos)
        .where(eq(insumos.id, insumoId))
        .limit(1);

      if (!before) {
        throw new AppError(404, 'NOT_FOUND', 'Insumo no encontrado.');
      }

      const [row] = await tx
        .update(insumos)
        .set(data)
        .where(eq(insumos.id, insumoId))
        .returning();

      await registrarAuditoria(tx, {
        entidad: 'insumos',
        entidadId: row.id,
        accion: data.activo === 0 && before.activo === 1 ? 'desactivar' : 'editar',
        actor: admin,
        antes: before,
        despues: row,
        meta,
      });

      return row;
    });

    return NextResponse.json({ insumo: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
