import { NextResponse } from 'next/server';
import { clearSessionCookie, getSessionFromCookies } from '@/server/auth/session';
import { db } from '@/server/db/client';
import { handleApiError } from '@/server/lib/errors';
import {
  extractRequestMeta,
  registrarAuditoria,
} from '@/server/modules/auditoria/auditoria.service';

export async function POST(request: Request) {
  try {
    const session = await getSessionFromCookies();
    await clearSessionCookie();
    if (session) {
      await registrarAuditoria(db, {
        entidad: 'usuarios',
        entidadId: session.userId,
        accion: 'logout',
        actor: session,
        meta: extractRequestMeta(request),
      });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
