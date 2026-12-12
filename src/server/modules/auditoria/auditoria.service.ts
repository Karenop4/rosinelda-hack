import crypto from 'node:crypto';
import { db as defaultDb } from '@/server/db/client';
import { auditLog } from '@/server/db/schema';

export type AuditAction =
  | 'crear'
  | 'editar'
  | 'desactivar'
  | 'anular'
  | 'login'
  | 'login_fallido'
  | 'logout'
  | 'ingreso_stock'
  | 'ajuste_stock'
  | 'cambio_configuracion';

const SENSITIVE_KEYS = new Set([
  'password',
  'passwordhash',
  'password_hash',
  'token',
  'secret',
  'authorization',
  'cookie',
  'cardnumber',
  'card_number',
  'cvv',
  'cvc',
  'pin',
]);

export function sanitizarParaAuditoria(value: unknown): unknown {
  if (value === null || value === undefined) return null;
  if (Array.isArray(value)) {
    return value.map((item) => sanitizarParaAuditoria(item));
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEYS.has(k.toLowerCase())) {
        continue;
      }
      out[k] = sanitizarParaAuditoria(v);
    }
    return out;
  }
  return value;
}

export interface AuditActor {
  userId?: number | null;
  email?: string | null;
  rol?: string | null;
}

export interface AuditRequestMeta {
  requestId?: string | null;
  ip?: string | null;
  userAgent?: string | null;
}

export function extractRequestMeta(request?: Request | null): AuditRequestMeta {
  if (!request) {
    return { requestId: crypto.randomUUID(), ip: null, userAgent: null };
  }
  const forwarded = request.headers.get('x-forwarded-for');
  const ip =
    forwarded?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    null;
  const userAgent = request.headers.get('user-agent')?.slice(0, 250) || null;
  const requestId = request.headers.get('x-request-id') || crypto.randomUUID();
  return { requestId, ip, userAgent };
}

type DbOrTx = Pick<typeof defaultDb, 'insert'>;

export interface RegistrarAuditoriaInput {
  entidad: string;
  entidadId?: string | number | null;
  accion: AuditAction;
  actor?: AuditActor | null;
  antes?: unknown;
  despues?: unknown;
  motivo?: string | null;
  meta?: AuditRequestMeta | null;
}

export async function registrarAuditoria(
  tx: DbOrTx,
  input: RegistrarAuditoriaInput,
) {
  const antesSanitizado =
    input.antes !== undefined && input.antes !== null
      ? JSON.stringify(sanitizarParaAuditoria(input.antes))
      : null;
  const despuesSanitizado =
    input.despues !== undefined && input.despues !== null
      ? JSON.stringify(sanitizarParaAuditoria(input.despues))
      : null;

  await tx.insert(auditLog).values({
    entidad: input.entidad,
    entidadId:
      input.entidadId !== undefined && input.entidadId !== null
        ? String(input.entidadId)
        : null,
    accion: input.accion,
    usuarioId: input.actor?.userId ?? null,
    usuarioEmail: input.actor?.email ?? null,
    rol: input.actor?.rol ?? null,
    antes: antesSanitizado,
    despues: despuesSanitizado,
    motivo: input.motivo ?? null,
    requestId: input.meta?.requestId ?? crypto.randomUUID(),
    ip: input.meta?.ip ?? null,
    userAgent: input.meta?.userAgent ?? null,
    createdAt: new Date().toISOString(),
  });
}
