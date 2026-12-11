import { NextResponse } from 'next/server';
import { requireRole } from '@/server/auth/guard';
import { AppError, handleApiError } from '@/server/lib/errors';
import { anularFactura } from '@/server/modules/facturas/facturas.service';

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const admin = await requireRole('admin');
    const { id } = await context.params;
    const facturaId = Number(id);
    if (!Number.isInteger(facturaId) || facturaId <= 0) {
      throw new AppError(400, 'INVALID_ID', 'ID de factura inválido.');
    }

    const body = await request.json();
    const updated = await anularFactura(facturaId, body?.motivo ?? '', admin.userId);

    return NextResponse.json({ factura: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
