import { NextResponse } from 'next/server';
import { asc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/server/db/client';
import { insumos, movimientosInventario } from '@/server/db/schema';
import { requireRole, requireUser } from '@/server/auth/guard';
import { AppError, handleApiError } from '@/server/lib/errors';
import {
  extractRequestMeta,
  registrarAuditoria,
} from '@/server/modules/auditoria/auditoria.service';

const createInsumoSchema = z.object({
  nombre: z.string().trim().min(2, 'Nombre muy corto').max(120),
  unidad: z.enum(['g', 'ml', 'unidad']),
  stockActual: z.number().int().min(0).default(0),
  stockMinimo: z.number().int().min(0).default(0),
  costoUnitarioCentavos: z.number().int().min(0).nullable().optional(),
}).strict();

export async function GET() {
  try {
    await requireUser();
    const list = await db.select().from(insumos).orderBy(asc(insumos.nombre));

    const enriched = list.map((item) => {
      const stockBajo = item.activo === 1 && item.stockActual <= item.stockMinimo;
      const sugerenciaReposicion = stockBajo
        ? Math.max(0, item.stockMinimo * 2 - item.stockActual)
        : 0;
      return {
        ...item,
        stockBajo,
        sugerenciaReposicion,
      };
    });

    return NextResponse.json({ insumos: enriched });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireRole('admin');
    const body = await request.json();
    const data = createInsumoSchema.parse(body);
    const meta = extractRequestMeta(request);

    const [existing] = await db
      .select({ id: insumos.id })
      .from(insumos)
      .where(eq(insumos.nombre, data.nombre))
      .limit(1);

    if (existing) {
      throw new AppError(409, 'DUPLICATE_INSUMO', 'Ya existe un insumo con ese nombre.');
    }

    const created = await db.transaction(async (tx) => {
      const [ins] = await tx
        .insert(insumos)
        .values({
          nombre: data.nombre,
          unidad: data.unidad,
          stockActual: data.stockActual,
          stockMinimo: data.stockMinimo,
          costoUnitarioCentavos: data.costoUnitarioCentavos ?? null,
          activo: 1,
        })
        .returning();

      if (data.stockActual > 0) {
        await tx.insert(movimientosInventario).values({
          insumoId: ins.id,
          tipo: 'ingreso',
          cantidad: data.stockActual,
          stockResultante: data.stockActual,
          usuarioId: admin.userId,
          nota: 'Stock inicial al crear insumo',
        });
      }

      await registrarAuditoria(tx, {
        entidad: 'insumos',
        entidadId: ins.id,
        accion: 'crear',
        actor: admin,
        despues: ins,
        meta,
      });

      return ins;
    });

    return NextResponse.json({ insumo: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
