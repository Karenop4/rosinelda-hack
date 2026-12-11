import { and, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db as defaultDb } from '@/server/db/client';
import {
  facturas,
  insumos,
  movimientosInventario,
  ventas,
} from '@/server/db/schema';
import { AppError } from '@/server/lib/errors';

export const anularFacturaSchema = z.object({
  motivo: z
    .string()
    .trim()
    .min(10, 'El motivo de anulación debe tener al menos 10 caracteres.')
    .max(300),
});

type DbInstance = typeof defaultDb;

export async function anularFactura(
  facturaId: number,
  motivo: string,
  adminUserId: number,
  db: DbInstance = defaultDb,
) {
  const parsed = anularFacturaSchema.parse({ motivo });

  return db.transaction(async (tx) => {
    const [factura] = await tx
      .select()
      .from(facturas)
      .where(eq(facturas.id, facturaId))
      .limit(1);

    if (!factura) {
      throw new AppError(404, 'NOT_FOUND', 'Factura no encontrada.');
    }

    if (factura.estado === 'anulada') {
      throw new AppError(409, 'ALREADY_VOIDED', 'Esta factura ya se encuentra anulada.');
    }

    const nowIso = new Date().toISOString();

    const [updatedFactura] = await tx
      .update(facturas)
      .set({
        estado: 'anulada',
        motivoAnulacion: parsed.motivo,
        anuladaPor: adminUserId,
        anuladaAt: nowIso,
      })
      .where(eq(facturas.id, facturaId))
      .returning();

    await tx
      .update(ventas)
      .set({ estado: 'anulada' })
      .where(eq(ventas.id, factura.ventaId));

    // Leer todos los consumos originales (salida_venta) de esa venta
    const consumos = await tx
      .select()
      .from(movimientosInventario)
      .where(
        and(
          eq(movimientosInventario.ventaId, factura.ventaId),
          eq(movimientosInventario.tipo, 'salida_venta'),
        ),
      );

    for (const consumo of consumos) {
      const cantidadDevolver = Math.abs(consumo.cantidad);
      if (cantidadDevolver <= 0) continue;

      const [updatedInsumo] = await tx
        .update(insumos)
        .set({
          stockActual: sql`${insumos.stockActual} + ${cantidadDevolver}`,
        })
        .where(eq(insumos.id, consumo.insumoId))
        .returning({ stockActual: insumos.stockActual });

      if (updatedInsumo) {
        await tx.insert(movimientosInventario).values({
          insumoId: consumo.insumoId,
          tipo: 'devolucion_anulacion',
          cantidad: cantidadDevolver,
          stockResultante: updatedInsumo.stockActual,
          ventaId: factura.ventaId,
          facturaId: factura.id,
          usuarioId: adminUserId,
          nota: `Anulación factura ${factura.numero}: ${parsed.motivo}`,
        });
      }
    }

    return updatedFactura;
  });
}
