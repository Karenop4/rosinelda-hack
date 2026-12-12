import { NextResponse } from 'next/server';
import { desc } from 'drizzle-orm';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { db } from '@/server/db/client';
import { promociones } from '@/server/db/schema';
import { requireRole, requireUser } from '@/server/auth/guard';
import { handleApiError } from '@/server/lib/errors';
import {
  extractRequestMeta,
  registrarAuditoria,
} from '@/server/modules/auditoria/auditoria.service';

const createPromoSchema = z.object({
  titulo: z.string().trim().min(3).max(140),
  descripcion: z.string().trim().min(5).max(500),
  imagenUrl: z.string().nullable().optional(),
  productoId: z.number().int().positive().nullable().optional(),
  tipoDescuento: z.enum(['porcentaje', 'monto', 'ninguno']).default('ninguno'),
  valorDescuento: z.number().int().min(0).default(0),
  fechaInicio: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  fechaFin: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  activa: z.number().int().min(0).max(1).default(1),
}).strict();

export async function GET() {
  try {
    await requireUser();
    const list = await db
      .select()
      .from(promociones)
      .orderBy(desc(promociones.createdAt), desc(promociones.id));
    return NextResponse.json({ promociones: list });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireRole('admin');
    const body = await request.json();
    const data = createPromoSchema.parse(body);
    const meta = extractRequestMeta(request);

    const created = await db.transaction(async (tx) => {
      const [row] = await tx
        .insert(promociones)
        .values({
          titulo: data.titulo,
          descripcion: data.descripcion,
          imagenUrl: data.imagenUrl ?? '/vibe/placeholder-helado.svg',
          productoId: data.productoId ?? null,
          tipoDescuento: data.tipoDescuento,
          valorDescuento: data.valorDescuento,
          fechaInicio: data.fechaInicio,
          fechaFin: data.fechaFin,
          activa: data.activa,
        })
        .returning();

      await registrarAuditoria(tx, {
        entidad: 'promociones',
        entidadId: row.id,
        accion: 'crear',
        actor: admin,
        despues: row,
        meta,
      });

      return row;
    });

    revalidatePath('/');
    revalidatePath('/promociones');

    return NextResponse.json({ promocion: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
