import { NextResponse } from 'next/server';
import { and, desc, eq, gte, lte, sql } from 'drizzle-orm';
import { db } from '@/server/db/client';
import { auditLog } from '@/server/db/schema';
import { requireRole } from '@/server/auth/guard';
import { handleApiError } from '@/server/lib/errors';

const VALID_ACTIONS = new Set([
  'crear',
  'editar',
  'desactivar',
  'anular',
  'login',
  'login_fallido',
  'logout',
  'ingreso_stock',
  'ajuste_stock',
  'cambio_configuracion',
]);

export async function GET(request: Request) {
  try {
    await requireRole('admin');
    const { searchParams } = new URL(request.url);
    const entidad = searchParams.get('entidad')?.trim();
    const accion = searchParams.get('accion')?.trim();
    const usuarioIdParam = searchParams.get('usuarioId')?.trim();
    const desde = searchParams.get('desde')?.trim();
    const hasta = searchParams.get('hasta')?.trim();
    const page = Math.max(1, Number(searchParams.get('page') || '1') || 1);
    const pageSize = Math.min(50, Math.max(5, Number(searchParams.get('pageSize') || '20') || 20));

    const conditions = [];
    if (entidad) {
      conditions.push(eq(auditLog.entidad, entidad));
    }
    if (accion && VALID_ACTIONS.has(accion)) {
      conditions.push(eq(auditLog.accion, accion as typeof auditLog.$inferSelect.accion));
    }
    if (usuarioIdParam && Number.isInteger(Number(usuarioIdParam))) {
      conditions.push(eq(auditLog.usuarioId, Number(usuarioIdParam)));
    }
    if (desde) {
      conditions.push(gte(auditLog.createdAt, `${desde}T00:00:00.000Z`));
    }
    if (hasta) {
      conditions.push(lte(auditLog.createdAt, `${hasta}T23:59:59.999Z`));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [[countRow], rows] = await Promise.all([
      db
        .select({ total: sql<number>`count(*)` })
        .from(auditLog)
        .where(whereClause),
      db
        .select()
        .from(auditLog)
        .where(whereClause)
        .orderBy(desc(auditLog.createdAt), desc(auditLog.id))
        .limit(pageSize)
        .offset((page - 1) * pageSize),
    ]);

    const total = Number(countRow?.total ?? 0);
    return NextResponse.json({
      registros: rows,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
