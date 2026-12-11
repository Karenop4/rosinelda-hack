import { NextResponse } from 'next/server';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { db } from '@/server/db/client';
import { usuarios } from '@/server/db/schema';
import { handleApiError, AppError } from '@/server/lib/errors';
import { setSessionCookie, signSessionToken } from '@/server/auth/session';

const loginSchema = z.object({
  email: z.string().email('Ingresa un correo válido.'),
  password: z.string().min(1, 'Ingresa tu contraseña.'),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password } = loginSchema.parse(body);

    const [user] = await db
      .select()
      .from(usuarios)
      .where(eq(usuarios.email, email.trim().toLowerCase()))
      .limit(1);

    if (!user || user.activo !== 1) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Correo o contraseña incorrectos.');
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Correo o contraseña incorrectos.');
    }

    const payload = {
      userId: user.id,
      email: user.email,
      nombre: user.nombre,
      rol: user.rol,
    };

    const token = await signSessionToken(payload);
    await setSessionCookie(token);

    return NextResponse.json({ user: payload });
  } catch (error) {
    return handleApiError(error);
  }
}
