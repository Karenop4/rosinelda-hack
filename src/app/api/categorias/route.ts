import { NextResponse } from 'next/server';
import { asc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/server/db/client';
import { categorias } from '@/server/db/schema';
import { requireRole, requireUser } from '@/server/auth/guard';
import { AppError, handleApiError } from '@/server/lib/errors';
import {
  extractRequestMeta,
  registrarAuditoria,
} from '@/server/modules/auditoria/auditoria.service';

const createCategoriaSchema = z.object({
  nombre: z.string().trim().min(2, 'Nombre muy corto').max(80),
  tipo: z.enum(['sabor', 'cono', 'copa', 'topping', 'bebida', 'otro']),
  orden: z.number().int().min(0).default(0),
}).strict();

export async function GET() {
  try {
    await requireUser();
    const list = await db
      .select()
      .from(categorias)
      .orderBy(asc(categorias.orden), asc(categorias.nombre));
    return NextResponse.json({ categorias: list });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireRole('admin');
    const body = await request.json();
    const data = createCategoriaSchema.parse(body);
    const meta = extractRequestMeta(request);

    const [existing] = await db
      .select({ id: categorias.id })
      .from(categorias)
      .where(eq(categorias.nombre, data.nombre))
      .limit(1);

    if (existing) {
      throw new AppError(409, 'DUPLICATE_CATEGORY', 'Ya existe una categoría con ese nombre.');
    }

    const created = await db.transaction(async (tx) => {
      const [row] = await tx
        .insert(categorias)
        .values({ ...data, activo: 1 })
        .returning();

      await registrarAuditoria(tx, {
        entidad: 'categorias',
        entidadId: row.id,
        accion: 'crear',
        actor: admin,
        despues: row,
        meta,
      });

      return row;
    });

    return NextResponse.json({ categoria: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
