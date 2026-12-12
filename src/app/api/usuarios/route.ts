import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { asc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/server/db/client';
import { usuarios } from '@/server/db/schema';
import { requireRole } from '@/server/auth/guard';
import { AppError, handleApiError } from '@/server/lib/errors';
import {
  extractRequestMeta,
  registrarAuditoria,
} from '@/server/modules/auditoria/auditoria.service';

const createUsuarioSchema = z
  .object({
    nombre: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres.').max(100),
    email: z.string().trim().email('Ingresa un correo electrónico válido.').max(120),
    password: z
      .string()
      .min(8, 'La contraseña debe tener al menos 8 caracteres.')
      .max(100),
    rol: z.enum(['admin', 'cajero']),
  })
  .strict();

export async function GET() {
  try {
    await requireRole('admin');
    const rows = await db
      .select({
        id: usuarios.id,
        nombre: usuarios.nombre,
        email: usuarios.email,
        rol: usuarios.rol,
        activo: usuarios.activo,
        createdAt: usuarios.createdAt,
        updatedAt: usuarios.updatedAt,
      })
      .from(usuarios)
      .orderBy(asc(usuarios.id));

    return NextResponse.json({ usuarios: rows });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireRole('admin');
    const body = await request.json();
    const data = createUsuarioSchema.parse(body);
    const normalizedEmail = data.email.toLowerCase();

    const [existing] = await db
      .select({ id: usuarios.id })
      .from(usuarios)
      .where(eq(usuarios.email, normalizedEmail))
      .limit(1);

    if (existing) {
      throw new AppError(
        409,
        'EMAIL_EXISTS',
        'Ya existe un empleado registrado con ese correo electrónico.',
      );
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const nowIso = new Date().toISOString();

    const created = await db.transaction(async (tx) => {
      const [user] = await tx
        .insert(usuarios)
        .values({
          nombre: data.nombre,
          email: normalizedEmail,
          passwordHash,
          rol: data.rol,
          activo: 1,
          createdAt: nowIso,
          updatedAt: nowIso,
          createdBy: admin.userId,
          updatedBy: admin.userId,
        })
        .returning({
          id: usuarios.id,
          nombre: usuarios.nombre,
          email: usuarios.email,
          rol: usuarios.rol,
          activo: usuarios.activo,
          createdAt: usuarios.createdAt,
        });

      await registrarAuditoria(tx, {
        entidad: 'usuarios',
        entidadId: user.id,
        accion: 'crear',
        actor: admin,
        despues: user,
        meta: extractRequestMeta(request),
      });

      return user;
    });

    return NextResponse.json({ usuario: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
