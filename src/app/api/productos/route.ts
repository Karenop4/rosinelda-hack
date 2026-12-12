import { NextResponse } from 'next/server';
import { asc } from 'drizzle-orm';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { db } from '@/server/db/client';
import { categorias, insumos, productos, recetas } from '@/server/db/schema';
import { requireRole, requireUser } from '@/server/auth/guard';
import { AppError, handleApiError } from '@/server/lib/errors';
import {
  extractRequestMeta,
  registrarAuditoria,
} from '@/server/modules/auditoria/auditoria.service';

const createProductoSchema = z.object({
  categoriaId: z.number().int().positive(),
  nombre: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres.').max(120),
  descripcion: z.string().trim().max(500).default(''),
  precioCentavos: z.number().int().min(1, 'El precio debe ser mayor a 0.'),
  imagenUrl: z.string().nullable().optional(),
  activo: z.number().int().min(0).max(1).default(1),
  destacado: z.number().int().min(0).max(1).default(0),
  receta: z
    .array(
      z.object({
        insumoId: z.number().int().positive(),
        cantidad: z.number().int().positive(),
      }),
    )
    .optional(),
});

export async function GET() {
  try {
    await requireUser();

    const [allProductos, allCategorias, allRecetas, allInsumos] = await Promise.all([
      db.select().from(productos).orderBy(asc(productos.nombre)),
      db.select().from(categorias),
      db.select().from(recetas),
      db.select().from(insumos),
    ]);

    const catMap = new Map(allCategorias.map((c) => [c.id, c]));
    const insumoMap = new Map(allInsumos.map((i) => [i.id, i]));
    const recetasByProd = new Map<
      number,
      Array<{ insumoId: number; insumoNombre: string; unidad: string; cantidad: number; stockActual: number }>
    >();

    for (const r of allRecetas) {
      const ins = insumoMap.get(r.insumoId);
      if (!ins) continue;
      const list = recetasByProd.get(r.productoId) ?? [];
      list.push({
        insumoId: r.insumoId,
        insumoNombre: ins.nombre,
        unidad: ins.unidad,
        cantidad: r.cantidad,
        stockActual: ins.stockActual,
      });
      recetasByProd.set(r.productoId, list);
    }

    const enriched = allProductos.map((p) => {
      const rec = recetasByProd.get(p.id) ?? [];
      const tieneReceta = rec.length > 0;
      const disponible =
        p.activo === 1 &&
        tieneReceta &&
        rec.every((item) => item.stockActual >= item.cantidad);

      return {
        ...p,
        categoriaNombre: catMap.get(p.categoriaId)?.nombre ?? 'Sin categoría',
        categoriaTipo: catMap.get(p.categoriaId)?.tipo ?? 'otro',
        receta: rec,
        tieneReceta,
        disponible,
      };
    });

    return NextResponse.json({ productos: enriched });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireRole('admin');
    const body = await request.json();
    const data = createProductoSchema.parse(body);

    const recetaItems = data.receta ?? [];
    if (data.activo === 1 && recetaItems.length === 0) {
      throw new AppError(
        400,
        'RECIPE_REQUIRED',
        'Un producto activo debe tener al menos un insumo en su receta.',
      );
    }

    const nowIso = new Date().toISOString();
    const created = await db.transaction(async (tx) => {
      const [prod] = await tx
        .insert(productos)
        .values({
          categoriaId: data.categoriaId,
          nombre: data.nombre,
          descripcion: data.descripcion,
          precioCentavos: data.precioCentavos,
          imagenUrl: data.imagenUrl ?? '/vibe/placeholder-helado.svg',
          activo: data.activo,
          destacado: data.destacado,
          createdAt: nowIso,
          updatedAt: nowIso,
          createdBy: admin.userId,
          updatedBy: admin.userId,
        })
        .returning();

      if (recetaItems.length > 0) {
        await tx.insert(recetas).values(
          recetaItems.map((r) => ({
            productoId: prod.id,
            insumoId: r.insumoId,
            cantidad: r.cantidad,
            createdAt: nowIso,
            updatedAt: nowIso,
            createdBy: admin.userId,
            updatedBy: admin.userId,
          })),
        );
      }

      await registrarAuditoria(tx, {
        entidad: 'productos',
        entidadId: prod.id,
        accion: 'crear',
        actor: admin,
        despues: prod,
        meta: extractRequestMeta(request),
      });

      return prod;
    });

    revalidatePath('/');
    revalidatePath('/menu');

    return NextResponse.json({ producto: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
