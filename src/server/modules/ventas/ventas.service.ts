import { and, eq, inArray, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db as defaultDb } from '@/server/db/client';
import {
  clientes,
  configuracion,
  facturas,
  insumos,
  intentosPago,
  movimientosInventario,
  productos,
  recetas,
  secuencias,
  ventaDetalle,
  ventas,
} from '@/server/db/schema';
import { calcularTotales } from '@/lib/money';
import { AppError } from '@/server/lib/errors';
import { getGuayaquilDayRangeUtc } from '@/server/lib/time';
import { pagoInputSchema, simularPago } from '@/server/modules/pagos/pagos.service';
import {
  registrarAuditoria,
  type AuditActor,
  type AuditRequestMeta,
} from '@/server/modules/auditoria/auditoria.service';

export const descuentoSchema = z
  .discriminatedUnion('tipo', [
    z.object({ tipo: z.literal('ninguno') }),
    z.object({ tipo: z.literal('porcentaje'), valorBp: z.number().int().min(0).max(10000) }),
    z.object({ tipo: z.literal('monto'), valorCentavos: z.number().int().min(0) }),
  ])
  .optional();

export const lineaInputSchema = z.object({
  productoId: z.number().int().positive(),
  cantidad: z.number().int().positive(),
});

export const cotizarInputSchema = z.object({
  lineas: z.array(lineaInputSchema).min(1, 'El pedido debe tener al menos un producto.'),
  descuento: descuentoSchema,
});

export const checkoutInputSchema = z.object({
  checkoutId: z.string().trim().min(8, 'checkoutId inválido').max(100),
  clienteId: z.number().int().positive().optional(),
  lineas: z.array(lineaInputSchema).min(1, 'El pedido debe tener al menos un producto.'),
  descuento: descuentoSchema,
  pago: pagoInputSchema,
});

export type CotizarInput = z.infer<typeof cotizarInputSchema>;
export type CheckoutInput = z.infer<typeof checkoutInputSchema>;

type DbInstance = typeof defaultDb;

async function getConfigMap(db: DbInstance): Promise<Map<string, string>> {
  const rows = await db.select().from(configuracion);
  return new Map(rows.map((r) => [r.clave, r.valor]));
}

export async function cotizarPedido(input: CotizarInput, db: DbInstance = defaultDb) {
  const parsed = cotizarInputSchema.parse(input);
  const cfg = await getConfigMap(db);
  const ivaBp = Number(cfg.get('iva_bp') ?? '1500');

  // Consolidar cantidades por productoId
  const qtyByProd = new Map<number, number>();
  for (const l of parsed.lineas) {
    qtyByProd.set(l.productoId, (qtyByProd.get(l.productoId) ?? 0) + l.cantidad);
  }
  const prodIds = Array.from(qtyByProd.keys());

  const prodRows = await db
    .select()
    .from(productos)
    .where(inArray(productos.id, prodIds));

  if (prodRows.length !== prodIds.length) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Uno o más productos no existen.');
  }

  for (const p of prodRows) {
    if (p.activo !== 1) {
      throw new AppError(
        409,
        'PRODUCT_INACTIVE',
        `El producto "${p.nombre}" está inactivo y no puede venderse.`,
      );
    }
  }

  const prodMap = new Map(prodRows.map((p) => [p.id, p]));

  const recetaRows = await db
    .select()
    .from(recetas)
    .where(inArray(recetas.productoId, prodIds));

  // Calcular consumo total por insumo
  const consumoByInsumo = new Map<number, number>();
  const recetasByProd = new Map<number, typeof recetaRows>();
  for (const r of recetaRows) {
    const arr = recetasByProd.get(r.productoId) ?? [];
    arr.push(r);
    recetasByProd.set(r.productoId, arr);
  }

  for (const [prodId, qty] of qtyByProd.entries()) {
    const rec = recetasByProd.get(prodId) ?? [];
    if (rec.length === 0) {
      const p = prodMap.get(prodId)!;
      throw new AppError(
        409,
        'MISSING_RECIPE',
        `El producto "${p.nombre}" no tiene receta configurada.`,
      );
    }
    for (const r of rec) {
      consumoByInsumo.set(
        r.insumoId,
        (consumoByInsumo.get(r.insumoId) ?? 0) + r.cantidad * qty,
      );
    }
  }

  const insumoIds = Array.from(consumoByInsumo.keys());
  const insumoRows = await db
    .select()
    .from(insumos)
    .where(inArray(insumos.id, insumoIds));

  const insumoMap = new Map(insumoRows.map((i) => [i.id, i]));
  const faltantes: Array<{
    insumoId: number;
    nombre: string;
    unidad: string;
    requerido: number;
    disponible: number;
  }> = [];

  for (const [insumoId, requerido] of consumoByInsumo.entries()) {
    const ins = insumoMap.get(insumoId);
    if (!ins || ins.stockActual < requerido) {
      faltantes.push({
        insumoId,
        nombre: ins?.nombre ?? `Insumo #${insumoId}`,
        unidad: ins?.unidad ?? 'unidad',
        requerido,
        disponible: ins?.stockActual ?? 0,
      });
    }
  }

  const lineasParaCalculo = Array.from(qtyByProd.entries()).map(([prodId, cantidad]) => {
    const p = prodMap.get(prodId)!;
    return {
      productoId: prodId,
      nombreProducto: p.nombre,
      precioUnitarioCentavos: p.precioCentavos,
      cantidad,
    };
  });

  const totales = calcularTotales(
    lineasParaCalculo.map((l) => ({
      precioUnitarioCentavos: l.precioUnitarioCentavos,
      cantidad: l.cantidad,
    })),
    parsed.descuento ?? { tipo: 'ninguno' },
    ivaBp,
  );

  return {
    lineas: lineasParaCalculo.map((l, idx) => ({
      ...l,
      totalLineaCentavos: totales.lineas[idx].totalLineaCentavos,
    })),
    totales,
    consumoByInsumo,
    faltantes,
    stockSuficiente: faltantes.length === 0,
    config: cfg,
  };
}

class StockRaceError extends Error {
  constructor(public readonly insumoId: number) {
    super(`Stock insuficiente para insumo ${insumoId}`);
  }
}

export async function ejecutarCheckout(
  input: CheckoutInput,
  usuarioId: number,
  db: DbInstance = defaultDb,
  auditContext?: { actor?: AuditActor; meta?: AuditRequestMeta },
) {
  const parsed = checkoutInputSchema.parse(input);

  // 1. Idempotencia: si ya existe una venta con ese checkoutId, devolverla
  const [existingVenta] = await db
    .select()
    .from(ventas)
    .where(eq(ventas.checkoutId, parsed.checkoutId))
    .limit(1);

  if (existingVenta) {
    const [existingFactura] = await db
      .select()
      .from(facturas)
      .where(eq(facturas.ventaId, existingVenta.id))
      .limit(1);
    const [existingIntento] = await db
      .select()
      .from(intentosPago)
      .where(eq(intentosPago.ventaId, existingVenta.id))
      .limit(1);

    return {
      idempotent: true,
      venta: existingVenta,
      factura: existingFactura,
      vueltoCentavos: existingIntento?.vueltoCentavos ?? 0,
    };
  }

  // 1b. Verificar si la caja de hoy está cerrada
  const { dateLabel: todayLabel } = getGuayaquilDayRangeUtc();
  const [cfgCaja] = await db
    .select()
    .from(configuracion)
    .where(eq(configuracion.clave, 'caja_cerrada_fecha'))
    .limit(1);

  if (cfgCaja?.valor === todayLabel) {
    throw new AppError(
      409,
      'CAJA_CERRADA',
      'La caja de hoy ya fue cerrada. Un administrador puede reabrirla si es necesario.',
    );
  }

  // 2. Resolver cliente (Consumidor final por defecto)
  let clienteId = parsed.clienteId;
  if (!clienteId) {
    const [cf] = await db
      .select({ id: clientes.id })
      .from(clientes)
      .where(eq(clientes.identificacion, '9999999999999'))
      .limit(1);
    if (!cf) {
      throw new AppError(
        500,
        'MISSING_DEFAULT_CLIENT',
        'No se encontró el cliente Consumidor final. Ejecuta el seed.',
      );
    }
    clienteId = cf.id;
  }

  // 3. Cotizar y pre-verificar stock
  const cotizacion = await cotizarPedido(
    { lineas: parsed.lineas, descuento: parsed.descuento },
    db,
  );

  if (!cotizacion.stockSuficiente) {
    throw new AppError(
      409,
      'STOCK_INSUFICIENTE',
      'No hay stock suficiente para completar este pedido.',
      { faltantes: cotizacion.faltantes },
    );
  }

  // 4. Simular pago
  const sim = simularPago(parsed.pago, cotizacion.totales.totalCentavos);

  if (!sim.aprobado) {
    // Registrar intento rechazado sin crear venta
    await db.insert(intentosPago).values({
      checkoutId: parsed.checkoutId,
      ventaId: null,
      metodo: parsed.pago.metodo,
      montoCentavos: cotizacion.totales.totalCentavos,
      estado: 'rechazado',
      motivoRechazo: sim.motivoRechazo,
      montoRecibidoCentavos: sim.montoRecibidoCentavos,
      vueltoCentavos: sim.vueltoCentavos,
      tarjetaUltimos4: sim.tarjetaUltimos4,
      referencia: sim.referencia,
      usuarioId,
    });

    await registrarAuditoria(db, {
      entidad: 'intentos_pago',
      entidadId: parsed.checkoutId,
      accion: 'crear',
      actor: auditContext?.actor ?? { userId: usuarioId },
      despues: {
        estado: 'rechazado',
        metodo: parsed.pago.metodo,
        montoCentavos: cotizacion.totales.totalCentavos,
        motivoRechazo: sim.motivoRechazo,
      },
      motivo: sim.motivoRechazo,
      meta: auditContext?.meta,
    });

    throw new AppError(
      402,
      'PAGO_RECHAZADO',
      sim.motivoRechazo || 'El pago fue rechazado.',
    );
  }

  const establecimiento = (cotizacion.config.get('establecimiento') || '001').padStart(3, '0');
  const puntoEmision = (cotizacion.config.get('punto_emision') || '001').padStart(3, '0');

  // 5. Transacción atómica de escritura
  try {
    const result = await db.transaction(async (tx) => {
      // 5a. Descontar stock con guardia atómica
      const descuentosAplicados = await Promise.all(
        Array.from(cotizacion.consumoByInsumo.entries()).map(
          async ([insumoId, cantidad]) => {
            const [updatedInsumo] = await tx
              .update(insumos)
              .set({
                stockActual: sql`${insumos.stockActual} - ${cantidad}`,
              })
              .where(
                and(
                  eq(insumos.id, insumoId),
                  sql`${insumos.stockActual} >= ${cantidad}`,
                ),
              )
              .returning({ stockActual: insumos.stockActual });

            if (!updatedInsumo) {
              throw new StockRaceError(insumoId);
            }

            return {
              insumoId,
              cantidad,
              stockResultante: updatedInsumo.stockActual,
            };
          },
        ),
      );

      // 5b. Insertar venta
      const [venta] = await tx
        .insert(ventas)
        .values({
          checkoutId: parsed.checkoutId,
          usuarioId,
          clienteId,
          subtotalCentavos: cotizacion.totales.subtotalCentavos,
          descuentoCentavos: cotizacion.totales.descuentoCentavos,
          baseImponibleCentavos: cotizacion.totales.baseImponibleCentavos,
          ivaPorcentajeBp: cotizacion.totales.ivaPorcentajeBp,
          ivaCentavos: cotizacion.totales.ivaCentavos,
          totalCentavos: cotizacion.totales.totalCentavos,
          formaPago: parsed.pago.metodo,
          estado: 'completada',
        })
        .returning();

      // 5c. Insertar detalle con copias de nombre y precio
      await tx.insert(ventaDetalle).values(
        cotizacion.lineas.map((l) => ({
          ventaId: venta.id,
          productoId: l.productoId,
          nombreProducto: l.nombreProducto,
          precioUnitarioCentavos: l.precioUnitarioCentavos,
          cantidad: l.cantidad,
          totalLineaCentavos: l.totalLineaCentavos,
        })),
      );

      // 5d. Insertar secuencia y factura
      const [seq] = await tx
        .update(secuencias)
        .set({ valor: sql`${secuencias.valor} + 1` })
        .where(eq(secuencias.nombre, 'factura'))
        .returning({ valor: secuencias.valor });

      let secuencial = seq?.valor;
      if (!secuencial) {
        const [insertedSeq] = await tx
          .insert(secuencias)
          .values({ nombre: 'factura', valor: 1 })
          .returning({ valor: secuencias.valor });
        secuencial = insertedSeq.valor;
      }

      const numeroFactura = `${establecimiento}-${puntoEmision}-${String(secuencial).padStart(9, '0')}`;

      const [factura] = await tx
        .insert(facturas)
        .values({
          ventaId: venta.id,
          numero: numeroFactura,
          secuencial,
          clienteId,
          subtotalCentavos: venta.subtotalCentavos,
          descuentoCentavos: venta.descuentoCentavos,
          baseImponibleCentavos: venta.baseImponibleCentavos,
          ivaPorcentajeBp: venta.ivaPorcentajeBp,
          ivaCentavos: venta.ivaCentavos,
          totalCentavos: venta.totalCentavos,
          formaPago: venta.formaPago,
          estado: 'emitida',
        })
        .returning();

      // 5e. Insertar movimientos de inventario (salida_venta)
      await tx.insert(movimientosInventario).values(
        descuentosAplicados.map((d) => ({
          insumoId: d.insumoId,
          tipo: 'salida_venta' as const,
          cantidad: -d.cantidad,
          stockResultante: d.stockResultante,
          ventaId: venta.id,
          facturaId: factura.id,
          usuarioId,
          nota: `Venta #${venta.id} · Factura ${numeroFactura}`,
        })),
      );

      // 5f. Insertar intento de pago aprobado
      await tx.insert(intentosPago).values({
        checkoutId: parsed.checkoutId,
        ventaId: venta.id,
        metodo: parsed.pago.metodo,
        montoCentavos: venta.totalCentavos,
        estado: 'aprobado',
        motivoRechazo: null,
        montoRecibidoCentavos: sim.montoRecibidoCentavos,
        vueltoCentavos: sim.vueltoCentavos,
        tarjetaUltimos4: sim.tarjetaUltimos4,
        referencia: sim.referencia,
        usuarioId,
      });

      await registrarAuditoria(tx, {
        entidad: 'ventas',
        entidadId: venta.id,
        accion: 'crear',
        actor: auditContext?.actor ?? { userId: usuarioId },
        despues: {
          ventaId: venta.id,
          facturaId: factura.id,
          facturaNumero: factura.numero,
          totalCentavos: venta.totalCentavos,
          formaPago: venta.formaPago,
        },
        meta: auditContext?.meta,
      });

      return {
        idempotent: false,
        venta,
        factura,
        vueltoCentavos: sim.vueltoCentavos ?? 0,
      };
    });

    return result;
  } catch (err) {
    if (err instanceof StockRaceError) {
      // Registrar intento rechazado fuera de la transacción revertida
      await db.insert(intentosPago).values({
        checkoutId: parsed.checkoutId,
        ventaId: null,
        metodo: parsed.pago.metodo,
        montoCentavos: cotizacion.totales.totalCentavos,
        estado: 'rechazado',
        motivoRechazo: 'Stock insuficiente al confirmar',
        montoRecibidoCentavos: sim.montoRecibidoCentavos,
        vueltoCentavos: null,
        tarjetaUltimos4: sim.tarjetaUltimos4,
        referencia: sim.referencia,
        usuarioId,
      });

      throw new AppError(
        409,
        'STOCK_INSUFICIENTE',
        'Stock insuficiente al confirmar la venta.',
      );
    }
    throw err;
  }
}
