import { NextResponse } from 'next/server';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { and, eq, gte, sql } from 'drizzle-orm';
import { db } from '@/server/db/client';
import { loginAttempts, usuarios } from '@/server/db/schema';
import { handleApiError, AppError } from '@/server/lib/errors';
import { setSessionCookie, signSessionToken } from '@/server/auth/session';
import {
  extractRequestMeta,
  registrarAuditoria,
} from '@/server/modules/auditoria/auditoria.service';

const loginSchema = z.object({
  email: z.string().email('Ingresa un correo válido.').max(120),
  password: z.string().min(1, 'Ingresa tu contraseña.').max(128),
});

const MAX_FAILED_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000; // 15 minutos
// Hash dummy válido de bcrypt para igualar tiempos cuando el correo no existe
const DUMMY_BCRYPT_HASH =
  '$2a$10$CwTycUXWue0Thq9StjUM0uJ8u6W3Q7vF5rZ0d3O2F8o5yX7V9s5yK';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password } = loginSchema.parse(body);
    const normalizedEmail = email.trim().toLowerCase();
    const meta = extractRequestMeta(request);
    const rateKey = `${meta.ip || 'unknown'}:${normalizedEmail}`;
    const windowStartIso = new Date(Date.now() - WINDOW_MS).toISOString();

    // 1. Verificar rate limit en BD
    const [attemptCount] = await db
      .select({ total: sql<number>`count(*)` })
      .from(loginAttempts)
      .where(
        and(
          eq(loginAttempts.clave, rateKey),
          gte(loginAttempts.createdAt, windowStartIso),
        ),
      );

    if (Number(attemptCount?.total ?? 0) >= MAX_FAILED_ATTEMPTS) {
      await registrarAuditoria(db, {
        entidad: 'usuarios',
        entidadId: normalizedEmail,
        accion: 'login_fallido',
        actor: { email: normalizedEmail },
        motivo: 'Bloqueo temporal por demasiados intentos fallidos (rate limit)',
        meta,
      });
      throw new AppError(
        429,
        'TOO_MANY_ATTEMPTS',
        'Demasiados intentos fallidos. Intenta nuevamente en 15 minutos.',
      );
    }

    const [user] = await db
      .select()
      .from(usuarios)
      .where(eq(usuarios.email, normalizedEmail))
      .limit(1);

    // 2. Comparación en tiempo similar aunque el usuario no exista
    const hashToCheck = user?.passwordHash ?? DUMMY_BCRYPT_HASH;
    const valid = await bcrypt.compare(password, hashToCheck);

    if (!user || user.activo !== 1 || !valid) {
      await db.insert(loginAttempts).values({
        clave: rateKey,
        ip: meta.ip,
        email: normalizedEmail,
        createdAt: new Date().toISOString(),
      });
      await registrarAuditoria(db, {
        entidad: 'usuarios',
        entidadId: user ? user.id : normalizedEmail,
        accion: 'login_fallido',
        actor: {
          userId: user?.id ?? null,
          email: normalizedEmail,
          rol: user?.rol ?? null,
        },
        motivo: !user
          ? 'Usuario no encontrado'
          : user.activo !== 1
            ? 'Usuario desactivado'
            : 'Contraseña incorrecta',
        meta,
      });
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Correo o contraseña incorrectos.');
    }

    // Limpiar intentos previos del usuario/IP al iniciar sesión con éxito
    await db.delete(loginAttempts).where(eq(loginAttempts.clave, rateKey));

    const payload = {
      userId: user.id,
      email: user.email,
      nombre: user.nombre,
      rol: user.rol,
    };

    const token = await signSessionToken(payload);
    await setSessionCookie(token);

    await registrarAuditoria(db, {
      entidad: 'usuarios',
      entidadId: user.id,
      accion: 'login',
      actor: payload,
      meta,
    });

    return NextResponse.json({ user: payload });
  } catch (error) {
    return handleApiError(error);
  }
}
