import { NextResponse } from 'next/server';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { db } from '@/server/db/client';
import { configuracion } from '@/server/db/schema';
import { requireRole, requireUser } from '@/server/auth/guard';
import { handleApiError } from '@/server/lib/errors';

const updateConfigSchema = z.record(z.string().min(1), z.string());

export async function GET() {
  try {
    await requireUser();
    const rows = await db.select().from(configuracion);
    const map: Record<string, string> = {};
    for (const r of rows) map[r.clave] = r.valor;
    return NextResponse.json({ configuracion: map });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: Request) {
  try {
    await requireRole('admin');
    const body = await request.json();
    const data = updateConfigSchema.parse(body);

    await db.transaction(async (tx) => {
      for (const [clave, valor] of Object.entries(data)) {
        await tx
          .insert(configuracion)
          .values({ clave, valor })
          .onConflictDoUpdate({
            target: configuracion.clave,
            set: { valor },
          });
      }
    });

    revalidatePath('/');
    revalidatePath('/menu');
    revalidatePath('/contacto');

    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
