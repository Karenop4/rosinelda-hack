import { NextResponse } from 'next/server';
import { requireUser } from '@/server/auth/guard';
import { handleApiError } from '@/server/lib/errors';
import { cotizarPedido } from '@/server/modules/ventas/ventas.service';

export async function POST(request: Request) {
  try {
    await requireUser();
    const body = await request.json();
    const cotizacion = await cotizarPedido(body);

    return NextResponse.json({
      lineas: cotizacion.lineas,
      totales: cotizacion.totales,
      stockSuficiente: cotizacion.stockSuficiente,
      faltantes: cotizacion.faltantes,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
