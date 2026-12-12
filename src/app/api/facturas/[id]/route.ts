import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import QRCode from 'qrcode';
import { db } from '@/server/db/client';
import {
  clientes,
  configuracion,
  facturas,
  usuarios,
  ventaDetalle,
} from '@/server/db/schema';
import { requireUser } from '@/server/auth/guard';
import { AppError, handleApiError } from '@/server/lib/errors';
import { generarClaveAccesoSri } from '@/server/modules/facturas/sri-xml';

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireUser();
    const { id } = await context.params;
    const facturaId = Number(id);
    if (!Number.isInteger(facturaId) || facturaId <= 0) {
      throw new AppError(400, 'INVALID_ID', 'ID de factura inválido.');
    }

    const [factura] = await db
      .select()
      .from(facturas)
      .where(eq(facturas.id, facturaId))
      .limit(1);

    if (!factura) {
      throw new AppError(404, 'NOT_FOUND', 'Factura no encontrada.');
    }

    const [[cliente], lineas, configRows, anuladaPorRows] = await Promise.all([
      db.select().from(clientes).where(eq(clientes.id, factura.clienteId)).limit(1),
      db.select().from(ventaDetalle).where(eq(ventaDetalle.ventaId, factura.ventaId)),
      db.select().from(configuracion),
      factura.anuladaPor
        ? db
            .select({ nombre: usuarios.nombre })
            .from(usuarios)
            .where(eq(usuarios.id, factura.anuladaPor))
            .limit(1)
        : Promise.resolve([]),
    ]);

    const cfg: Record<string, string> = {};
    for (const r of configRows) cfg[r.clave] = r.valor;

    const rucLocal = cfg.ruc_local || '1099999999001';
    const claveAccesoSri = generarClaveAccesoSri({
      fechaIso: factura.createdAt,
      ruc: rucLocal,
      numeroFactura: factura.numero,
      ambiente: '1',
    });

    const qrText = `LA-ROSINELDA|SRI-BETA|${factura.numero}|CLAVE:${claveAccesoSri}|TOTAL:${(factura.totalCentavos / 100).toFixed(2)}`;
    const qrDataUrl = await QRCode.toDataURL(qrText, {
      width: 140,
      margin: 1,
    });

    return NextResponse.json({
      factura: {
        ...factura,
        anuladaPorNombre: anuladaPorRows[0]?.nombre ?? null,
        claveAccesoSri,
      },
      cliente,
      lineas,
      local: {
        nombre: cfg.nombre_local || 'La Rosinelda',
        ruc: rucLocal,
        direccion: cfg.direccion || 'Ibarra, Imbabura, Ecuador',
        telefono: cfg.telefono || '',
      },
      qrDataUrl,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
