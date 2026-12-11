import { NextResponse } from 'next/server';
import { desc, eq } from 'drizzle-orm';
import { db } from '@/server/db/client';
import { clientes, facturas, usuarios, ventas } from '@/server/db/schema';
import { requireUser } from '@/server/auth/guard';
import { handleApiError } from '@/server/lib/errors';

export async function GET() {
  try {
    const user = await requireUser();

    const rows = await db
      .select({
        id: ventas.id,
        checkoutId: ventas.checkoutId,
        subtotalCentavos: ventas.subtotalCentavos,
        descuentoCentavos: ventas.descuentoCentavos,
        ivaCentavos: ventas.ivaCentavos,
        totalCentavos: ventas.totalCentavos,
        formaPago: ventas.formaPago,
        estado: ventas.estado,
        createdAt: ventas.createdAt,
        clienteNombre: clientes.nombre,
        cajeroNombre: usuarios.nombre,
        facturaId: facturas.id,
        facturaNumero: facturas.numero,
      })
      .from(ventas)
      .innerJoin(clientes, eq(ventas.clienteId, clientes.id))
      .innerJoin(usuarios, eq(ventas.usuarioId, usuarios.id))
      .leftJoin(facturas, eq(facturas.ventaId, ventas.id))
      .where(user.rol === 'cajero' ? eq(ventas.usuarioId, user.userId) : undefined)
      .orderBy(desc(ventas.createdAt), desc(ventas.id))
      .limit(100);

    return NextResponse.json({ ventas: rows });
  } catch (error) {
    return handleApiError(error);
  }
}
