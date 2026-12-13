import { NextResponse } from 'next/server';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { db } from '@/server/db/client';
import { configuracion } from '@/server/db/schema';
import { requireRole, requireUser } from '@/server/auth/guard';
import { AppError, handleApiError } from '@/server/lib/errors';
import {
  extractRequestMeta,
  registrarAuditoria,
} from '@/server/modules/auditoria/auditoria.service';

const ALLOWED_CONFIG_KEYS = new Set([
  'iva_bp',
  'nombre_local',
  'direccion',
  'telefono',
  'whatsapp',
  'email',
  'horario',
  'ruc_local',
  'establecimiento',
  'punto_emision',
  'historia',
  'redes',
  'imagen_portada',
  'video_promocional',
  'producto_del_dia_id',
  'mapa_url',
  'hero_image_url',
  'hero_video_url',
  'fidelidad_activa',
  'fidelidad_meta',
  'fidelidad_premio_centavos',
  'caja_cerrada_fecha',
]);

const updateConfigSchema = z.record(z.string().min(1).max(60), z.string().max(4000));

function validateConfigEntries(data: Record<string, string>) {
  for (const [clave, valor] of Object.entries(data)) {
    if (!ALLOWED_CONFIG_KEYS.has(clave)) {
      throw new AppError(400, 'INVALID_CONFIG_KEY', `Clave de configuración no permitida: ${clave}`);
    }
    if (clave === 'iva_bp') {
      const n = Number(valor);
      if (!Number.isInteger(n) || n < 0 || n > 10000) {
        throw new AppError(400, 'INVALID_IVA', 'El IVA en puntos básicos debe ser un entero entre 0 y 10000.');
      }
    }
    if ((clave === 'establecimiento' || clave === 'punto_emision') && !/^\d{1,3}$/.test(valor.trim())) {
      throw new AppError(400, 'INVALID_EMISSION_CODE', `${clave} debe tener entre 1 y 3 dígitos numéricos.`);
    }
  }
}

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
    const admin = await requireRole('admin');
    const body = await request.json();
    const data = updateConfigSchema.parse(body);
    validateConfigEntries(data);

    const nowIso = new Date().toISOString();
    await db.transaction(async (tx) => {
      const prevRows = await tx.select().from(configuracion);
      const antes: Record<string, string> = {};
      for (const r of prevRows) {
        if (r.clave in data) antes[r.clave] = r.valor;
      }

      await Promise.all(
        Object.entries(data).map(([clave, valor]) =>
          tx
            .insert(configuracion)
            .values({ clave, valor, updatedAt: nowIso, updatedBy: admin.userId })
            .onConflictDoUpdate({
              target: configuracion.clave,
              set: { valor, updatedAt: nowIso, updatedBy: admin.userId },
            }),
        ),
      );

      await registrarAuditoria(tx, {
        entidad: 'configuracion',
        entidadId: 'global',
        accion: 'cambio_configuracion',
        actor: admin,
        antes,
        despues: data,
        meta: extractRequestMeta(request),
      });
    });

    revalidatePath('/');
    revalidatePath('/menu');
    revalidatePath('/contacto');

    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
