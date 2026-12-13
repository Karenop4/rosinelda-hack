import { NextResponse } from 'next/server';
import { asc, eq, like, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/server/db/client';
import { clientes, ventas } from '@/server/db/schema';
import { requireUser } from '@/server/auth/guard';
import { AppError, handleApiError } from '@/server/lib/errors';

const createClienteSchema = z.object({
  tipoIdentificacion: z.enum(['cedula', 'ruc']),
  identificacion: z
    .string()
    .trim()
    .regex(/^\d{10,13}$/, 'La identificación debe tener entre 10 y 13 dígitos.'),
  nombre: z.string().trim().min(2, 'Ingresa el nombre del cliente.').max(120),
  email: z.string().trim().email('Correo inválido').optional().or(z.literal('')),
  telefono: z.string().trim().max(30).optional().or(z.literal('')),
  direccion: z.string().trim().max(200).optional().or(z.literal('')),
});

export async function GET(request: Request) {
  try {
    await requireUser();
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q')?.trim();

    if (!q) {
      return NextResponse.json({ clientes: [] });
    }

    const rows = await db
      .select({
        id: clientes.id,
        tipoIdentificacion: clientes.tipoIdentificacion,
        identificacion: clientes.identificacion,
        nombre: clientes.nombre,
        email: clientes.email,
        telefono: clientes.telefono,
        direccion: clientes.direccion,
        comprasCompletadas: sql<number>`coalesce((select count(*) from ${ventas} where ${ventas.clienteId} = ${clientes.id} and ${ventas.estado} = 'completada'), 0)`,
      })
      .from(clientes)
      .where(
        or(
          like(clientes.identificacion, `%${q}%`),
          like(clientes.nombre, `%${q}%`),
        ),
      )
      .orderBy(asc(clientes.nombre))
      .limit(10);

    return NextResponse.json({
      clientes: rows.map((r) => ({
        ...r,
        comprasCompletadas: Number(r.comprasCompletadas),
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireUser();
    const body = await request.json();
    const data = createClienteSchema.parse(body);

    const [existing] = await db
      .select({ id: clientes.id })
      .from(clientes)
      .where(eq(clientes.identificacion, data.identificacion))
      .limit(1);

    if (existing) {
      throw new AppError(
        409,
        'DUPLICATE_CLIENT',
        'Ya existe un cliente registrado con esa identificación.',
      );
    }

    const [created] = await db
      .insert(clientes)
      .values({
        tipoIdentificacion: data.tipoIdentificacion,
        identificacion: data.identificacion,
        nombre: data.nombre,
        email: data.email || null,
        telefono: data.telefono || null,
        direccion: data.direccion || null,
      })
      .returning();

    return NextResponse.json(
      { cliente: { ...created, comprasCompletadas: 0 } },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
