import { NextResponse } from 'next/server';
import { and, desc, eq, sql } from 'drizzle-orm';
import { db } from '@/server/db/client';
import { clientes, facturas, usuarios, ventas } from '@/server/db/schema';
import { requireUser } from '@/server/auth/guard';
import { handleApiError } from '@/server/lib/errors';
import { getGuayaquilDayRangeUtc } from '@/server/lib/time';

function csvCell(val: string | number | null | undefined): string {
  const s = String(val ?? '');
  if (/[",\n\r]/.test(s)) {
    return `"${s.replaceAll('"', '""')}"`;
  }
  return s;
}

export async function GET() {
  try {
    const user = await requireUser();
    const { startSql, endSql, dateLabel } = getGuayaquilDayRangeUtc();

    const conds = [
      sql`replace(${ventas.createdAt}, 'T', ' ') >= ${startSql}`,
      sql`replace(${ventas.createdAt}, 'T', ' ') < ${endSql}`,
    ];
    if (user.rol === 'cajero') {
      conds.push(eq(ventas.usuarioId, user.userId));
    }

    const rows = await db
      .select({
        createdAt: ventas.createdAt,
        facturaNumero: facturas.numero,
        clienteNombre: clientes.nombre,
        clienteIdent: clientes.identificacion,
        cajeroNombre: usuarios.nombre,
        formaPago: ventas.formaPago,
        subtotalCentavos: ventas.subtotalCentavos,
        descuentoCentavos: ventas.descuentoCentavos,
        ivaCentavos: ventas.ivaCentavos,
        totalCentavos: ventas.totalCentavos,
        estado: ventas.estado,
      })
      .from(ventas)
      .innerJoin(clientes, eq(ventas.clienteId, clientes.id))
      .innerJoin(usuarios, eq(ventas.usuarioId, usuarios.id))
      .leftJoin(facturas, eq(facturas.ventaId, ventas.id))
      .where(and(...conds))
      .orderBy(desc(ventas.createdAt));

    const header = [
      'Fecha',
      'Factura',
      'Cliente',
      'Identificacion',
      'Empleado',
      'FormaPago',
      'SubtotalUSD',
      'DescuentoUSD',
      'IVAUSD',
      'TotalUSD',
      'Estado',
    ].join(',');

    const lines = rows.map((r) =>
      [
        csvCell(r.createdAt),
        csvCell(r.facturaNumero ?? ''),
        csvCell(r.clienteNombre),
        csvCell(r.clienteIdent),
        csvCell(r.cajeroNombre),
        csvCell(r.formaPago),
        (r.subtotalCentavos / 100).toFixed(2),
        (r.descuentoCentavos / 100).toFixed(2),
        (r.ivaCentavos / 100).toFixed(2),
        (r.totalCentavos / 100).toFixed(2),
        csvCell(r.estado),
      ].join(','),
    );

    const csv = `\uFEFF${[header, ...lines].join('\r\n')}`;

    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="cierre-rosinelda-${dateLabel}.csv"`,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
