import { NextResponse } from 'next/server';
import { asc, eq } from 'drizzle-orm';
import { db } from '@/server/db/client';
import { categorias, configuracion, productos } from '@/server/db/schema';
import { precioConIvaCentavos } from '@/lib/money';
import { handleApiError } from '@/server/lib/errors';

export async function GET() {
  try {
    const [cats, prods, cfgRows] = await Promise.all([
      db
        .select({
          id: categorias.id,
          nombre: categorias.nombre,
          tipo: categorias.tipo,
        })
        .from(categorias)
        .where(eq(categorias.activo, 1))
        .orderBy(asc(categorias.orden), asc(categorias.nombre)),
      db
        .select({
          id: productos.id,
          categoriaId: productos.categoriaId,
          nombre: productos.nombre,
          descripcion: productos.descripcion,
          precioCentavos: productos.precioCentavos,
          imagenUrl: productos.imagenUrl,
          destacado: productos.destacado,
        })
        .from(productos)
        .where(eq(productos.activo, 1))
        .orderBy(asc(productos.nombre)),
      db.select({ clave: configuracion.clave, valor: configuracion.valor }).from(configuracion),
    ]);

    const cfgMap = new Map(cfgRows.map((c) => [c.clave, c.valor]));
    const ivaBp = Number(cfgMap.get('iva_bp') ?? '1500');
    const catMap = new Map(cats.map((c) => [c.id, c.nombre]));

    return NextResponse.json({
      ivaBp,
      categorias: cats,
      productos: prods.map((p) => ({
        ...p,
        categoriaNombre: catMap.get(p.categoriaId) ?? '',
        precioConIvaCentavos: precioConIvaCentavos(p.precioCentavos, ivaBp),
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
