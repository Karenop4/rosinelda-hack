import { NextResponse } from 'next/server';
import { and, desc, eq, gte, lt, sql } from 'drizzle-orm';
import { db } from '@/server/db/client';
import {
  categorias,
  configuracion,
  insumos,
  productos,
  usuarios,
  ventaDetalle,
  ventas,
} from '@/server/db/schema';
import { requireUser } from '@/server/auth/guard';
import { handleApiError } from '@/server/lib/errors';
import {
  getGuayaquilPeriodRangeUtc,
  type DashboardPeriodo,
} from '@/server/lib/time';

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(request.url);
    const rawPeriodo = searchParams.get('periodo');
    const periodo: DashboardPeriodo =
      rawPeriodo === 'mes' || rawPeriodo === 'anio' ? rawPeriodo : 'dia';
    const fechaParam = searchParams.get('fecha');

    const { startSql, endSql, label, todayLabel } = getGuayaquilPeriodRangeUtc(
      periodo,
      fechaParam,
    );

    const baseVentaConds = [
      eq(ventas.estado, 'completada'),
      sql`replace(${ventas.createdAt}, 'T', ' ') >= ${startSql}`,
      sql`replace(${ventas.createdAt}, 'T', ' ') < ${endSql}`,
    ];
    if (user.rol === 'cajero') {
      baseVentaConds.push(eq(ventas.usuarioId, user.userId));
    }

    const topConds = [eq(ventas.estado, 'completada')];
    if (user.rol === 'cajero') {
      topConds.push(eq(ventas.usuarioId, user.userId));
    }
    const sevenDaysAgo = new Date(Date.now() - 7 * 86400000).toISOString();

    const [
      [resumenDia],
      porFormaPagoRows,
      topProductos,
      insumosBajoStock,
      [heladoDelDia],
    ] = await Promise.all([
      // 1. Ventas del día (cantidad y total)
      db
        .select({
          cantidadVentas: sql<number>`count(*)`,
          totalCentavos: sql<number>`coalesce(sum(${ventas.totalCentavos}), 0)`,
        })
        .from(ventas)
        .where(and(...baseVentaConds)),
      // 2. Total por forma de pago (hoy)
      db
        .select({
          formaPago: ventas.formaPago,
          cantidad: sql<number>`count(*)`,
          totalCentavos: sql<number>`coalesce(sum(${ventas.totalCentavos}), 0)`,
        })
        .from(ventas)
        .where(and(...baseVentaConds))
        .groupBy(ventas.formaPago),
      // 3. Productos más vendidos (top 5 por cantidad, ventas completadas)
      db
        .select({
          productoId: ventaDetalle.productoId,
          nombreProducto: ventaDetalle.nombreProducto,
          unidades: sql<number>`sum(${ventaDetalle.cantidad})`,
          totalCentavos: sql<number>`sum(${ventaDetalle.totalLineaCentavos})`,
        })
        .from(ventaDetalle)
        .innerJoin(ventas, eq(ventaDetalle.ventaId, ventas.id))
        .where(and(...topConds))
        .groupBy(ventaDetalle.productoId, ventaDetalle.nombreProducto)
        .orderBy(desc(sql`sum(${ventaDetalle.cantidad})`))
        .limit(5),
      // 4. Insumos con stock bajo
      db
        .select({
          id: insumos.id,
          nombre: insumos.nombre,
          unidad: insumos.unidad,
          stockActual: insumos.stockActual,
          stockMinimo: insumos.stockMinimo,
        })
        .from(insumos)
        .where(
          sql`${insumos.activo} = 1 AND ${insumos.stockActual} <= ${insumos.stockMinimo}`,
        ),
      // 5. Extra: Helado del día (sabor más vendido últimos 7 días)
      db
        .select({
          productoId: productos.id,
          nombre: productos.nombre,
          unidades: sql<number>`sum(${ventaDetalle.cantidad})`,
        })
        .from(ventaDetalle)
        .innerJoin(ventas, eq(ventaDetalle.ventaId, ventas.id))
        .innerJoin(productos, eq(ventaDetalle.productoId, productos.id))
        .innerJoin(categorias, eq(productos.categoriaId, categorias.id))
        .where(
          and(
            eq(ventas.estado, 'completada'),
            sql`replace(${ventas.createdAt}, 'T', ' ') >= ${sevenDaysAgo.replace('T', ' ').slice(0, 19)}`,
            eq(categorias.tipo, 'sabor'),
          ),
        )
        .groupBy(productos.id, productos.nombre)
        .orderBy(desc(sql`sum(${ventaDetalle.cantidad})`))
        .limit(1),
    ]);

    const ventasPorEmpleado = await db
      .select({
        usuarioId: usuarios.id,
        nombre: usuarios.nombre,
        rol: usuarios.rol,
        cantidadVentas: sql<number>`count(*)`,
        totalCentavos: sql<number>`coalesce(sum(${ventas.totalCentavos}), 0)`,
      })
      .from(ventas)
      .innerJoin(usuarios, eq(ventas.usuarioId, usuarios.id))
      .where(and(...baseVentaConds))
      .groupBy(usuarios.id, usuarios.nombre, usuarios.rol)
      .orderBy(desc(sql`sum(${ventas.totalCentavos})`));

    const formasPagoMap = new Map(
      porFormaPagoRows.map((r) => [
        r.formaPago,
        {
          formaPago: r.formaPago,
          cantidad: Number(r.cantidad),
          totalCentavos: Number(r.totalCentavos),
        },
      ]),
    );
    const totalPorFormaPago = (['efectivo', 'tarjeta', 'transferencia'] as const).map(
      (metodo) =>
        formasPagoMap.get(metodo) ?? {
          formaPago: metodo,
          cantidad: 0,
          totalCentavos: 0,
        },
    );

    const [cfgCaja] = await db
      .select()
      .from(configuracion)
      .where(eq(configuracion.clave, 'caja_cerrada_fecha'))
      .limit(1);

    const cajaCerradaHoy = cfgCaja?.valor === todayLabel;

    return NextResponse.json({
      fecha: label,
      periodo,
      cajaCerradaHoy,
      rol: user.rol,
      ventasDia: {
        cantidad: Number(resumenDia?.cantidadVentas ?? 0),
        totalCentavos: Number(resumenDia?.totalCentavos ?? 0),
      },
      totalPorFormaPago,
      ventasPorEmpleado: ventasPorEmpleado.map((e) => ({
        ...e,
        cantidadVentas: Number(e.cantidadVentas),
        totalCentavos: Number(e.totalCentavos),
      })),
      topProductos: topProductos.map((p) => ({
        ...p,
        unidades: Number(p.unidades),
        totalCentavos: Number(p.totalCentavos),
      })),
      insumosBajoStock: insumosBajoStock.map((i) => ({
        ...i,
        sugerenciaReposicion: Math.max(0, i.stockMinimo * 2 - i.stockActual),
      })),
      heladoDelDia: heladoDelDia
        ? { nombre: heladoDelDia.nombre, unidades: Number(heladoDelDia.unidades) }
        : null,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
