import { eq } from 'drizzle-orm';
import { db } from '@/server/db/client';
import { usuarios } from '@/server/db/schema';
import { AppError } from '@/server/lib/errors';
import { getSessionFromCookies, type SessionPayload, type UserRole } from './session';

export async function getSessionUser(): Promise<SessionPayload | null> {
  const session = await getSessionFromCookies();
  if (!session) return null;

  const [dbUser] = await db
    .select({
      id: usuarios.id,
      email: usuarios.email,
      nombre: usuarios.nombre,
      rol: usuarios.rol,
      activo: usuarios.activo,
    })
    .from(usuarios)
    .where(eq(usuarios.id, session.userId))
    .limit(1);

  if (!dbUser || dbUser.activo !== 1) {
    return null;
  }

  return {
    userId: dbUser.id,
    email: dbUser.email,
    nombre: dbUser.nombre,
    rol: dbUser.rol,
  };
}

export async function requireUser(): Promise<SessionPayload> {
  const user = await getSessionUser();
  if (!user) {
    throw new AppError(401, 'UNAUTHORIZED', 'Debes iniciar sesión para continuar.');
  }
  return user;
}

export async function requireRole(role: UserRole): Promise<SessionPayload> {
  const user = await requireUser();
  if (user.rol !== role) {
    throw new AppError(
      403,
      'FORBIDDEN',
      'No tienes permisos suficientes para realizar esta acción.',
    );
  }
  return user;
}
