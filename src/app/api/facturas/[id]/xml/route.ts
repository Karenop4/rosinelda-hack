import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/server/db/client';
import { clientes, configuracion, facturas, ventaDetalle } from '@/server/db/schema';
import { requireUser } from '@/server/auth/guard';
import { AppError, handleApiError } from '@/server/lib/errors';
import {
  generarClaveAccesoSri,
  generarXmlFacturaSri,
} from '@/server/modules/facturas/sri-xml';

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

    const [[cliente], lineas, configRows] = await Promise.all([
      db.select().from(clientes).where(eq(clientes.id, factura.clienteId)).limit(1),
      db.select().from(ventaDetalle).where(eq(ventaDetalle.ventaId, factura.ventaId)),
      db.select().from(configuracion),
    ]);

    const cfg: Record<string, string> = {};
    for (const r of configRows) cfg[r.clave] = r.valor;

    const local = {
      nombre: cfg.nombre_local || 'La Rosinelda',
      ruc: cfg.ruc_local || '1099999999001',
      direccion: cfg.direccion || 'Ibarra, Imbabura, Ecuador',
    };

    const claveAcceso = generarClaveAccesoSri({
      fechaIso: factura.createdAt,
      ruc: local.ruc,
      numeroFactura: factura.numero,
      ambiente: '1',
    });

    const xml = generarXmlFacturaSri({
      claveAcceso,
      local,
      factura,
      cliente,
      lineas,
    });

    return new NextResponse(xml, {
      status: 200,
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Content-Disposition': `attachment; filename="SRI-BETA-${factura.numero}.xml"`,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
