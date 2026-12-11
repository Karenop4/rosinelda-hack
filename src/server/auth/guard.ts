import { AppError } from '@/server/lib/errors';
import { getSessionFromCookies, type SessionPayload, type UserRole } from './session';

export async function getSessionUser(): Promise<SessionPayload | null> {
  return getSessionFromCookies();
}

export async function requireUser(): Promise<SessionPayload> {
  const user = await getSessionFromCookies();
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
