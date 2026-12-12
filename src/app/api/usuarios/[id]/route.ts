import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { and, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/server/db/client';
import { usuarios } from '@/server/db/schema';
import { requireRole } from '@/server/auth/guard';
import { AppError, handleApiError } from '@/server/lib/errors';
import {
  extractRequestMeta,
  registrarAuditoria,
} from '@/server/modules/auditoria/auditoria.service';

const patchUsuarioSchema = z
  .object({
    nombre: z.string().trim().min(2).max(100).optional(),
    rol: z.enum(['admin', 'cajero']).optional(),
    activo: z.number().int().min(0).max(1).optional(),
    password: z.string().min(8).max(100).optional(),
  })
  .strict();

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const admin = await requireRole('admin');
    const { id } = await context.params;
    const targetId = Number(id);
    if (!Number.isInteger(targetId) || targetId <= 0) {
      throw new AppError(400, 'INVALID_ID', 'ID de usuario inválido.');
    }

    const body = await request.json();
    const data = patchUsuarioSchema.parse(body);

    if (targetId === admin.userId && data.activo === 0) {
      throw new AppError(
        400,
        'SELF_DEACTIVATION_FORBIDDEN',
        'No puedes desactivar tu propia cuenta de administrador.',
      );
    }

    const updated = await db.transaction(async (tx) => {
      const [antes] = await tx
        .select({
          id: usuarios.id,
          nombre: usuarios.nombre,
          email: usuarios.email,
          rol: usuarios.rol,
          activo: usuarios.activo,
        })
        .from(usuarios)
        .where(eq(usuarios.id, targetId))
        .limit(1);

      if (!antes) {
        throw new AppError(404, 'NOT_FOUND', 'Empleado no encontrado.');
      }

      // Evitar dejar el sistema sin administradores activos
      const removingAdmin =
        antes.rol === 'admin' &&
        antes.activo === 1 &&
        (data.activo === 0 || data.rol === 'cajero');

      if (removingAdmin) {
        const [countRow] = await tx
          .select({ total: sql<number>`count(*)` })
          .from(usuarios)
          .where(and(eq(usuarios.rol, 'admin'), eq(usuarios.activo, 1)));

        if (Number(countRow?.total ?? 0) <= 1) {
          throw new AppError(
            409,
            'LAST_ADMIN_REQUIRED',
            'Debe permanecer al menos un administrador activo en el sistema.',
          );
        }
      }

      const updateValues: Partial<typeof usuarios.$inferInsert> = {
        updatedAt: new Date().toISOString(),
        updatedBy: admin.userId,
      };
      if (data.nombre !== undefined) updateValues.nombre = data.nombre;
      if (data.rol !== undefined) updateValues.rol = data.rol;
      if (data.activo !== undefined) updateValues.activo = data.activo;
      if (data.password !== undefined) {
        updateValues.passwordHash = await bcrypt.hash(data.password, 10);
      }

      const [nextUser] = await tx
        .update(usuarios)
        .set(updateValues)
        .where(eq(usuarios.id, targetId))
        .returning({
          id: usuarios.id,
          nombre: usuarios.nombre,
          email: usuarios.email,
          rol: usuarios.rol,
          activo: usuarios.activo,
          updatedAt: usuarios.updatedAt,
        });

      await registrarAuditoria(tx, {
        entidad: 'usuarios',
        entidadId: targetId,
        accion: data.activo === 0 && antes.activo === 1 ? 'desactivar' : 'editar',
        actor: admin,
        antes,
        despues: { ...nextUser, passwordChanged: Boolean(data.password) },
        meta: extractRequestMeta(request),
      });

      return nextUser;
    });

    return NextResponse.json({ usuario: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
