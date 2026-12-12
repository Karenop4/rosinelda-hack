import { describe, it, expect, beforeEach } from 'vitest';
import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { migrate } from 'drizzle-orm/libsql/migrator';
import { eq, sql } from 'drizzle-orm';
import * as schema from '@/server/db/schema';
import {
  registrarAuditoria,
  sanitizarParaAuditoria,
} from '@/server/modules/auditoria/auditoria.service';
import { getGuayaquilRangeUtc } from '@/server/lib/time';

describe('Auditoría, inmutabilidad y zona horaria Guayaquil', () => {
  let db: ReturnType<typeof drizzle<typeof schema>>;

  beforeEach(async () => {
    const client = createClient({ url: ':memory:' });
    await client.execute('PRAGMA foreign_keys = ON');
    db = drizzle(client, { schema });
    await migrate(db, { migrationsFolder: './drizzle' });

    await db.insert(schema.usuarios).values({
      nombre: 'Admin Test',
      email: 'admin@rosinelda.test',
      passwordHash: 'hash-super-secreto',
      rol: 'admin',
      activo: 1,
    });
  });

  it('sanitizarParaAuditoria elimina passwordHash y campos sensibles', () => {
    const clean = sanitizarParaAuditoria({
      id: 1,
      email: 'a@b.com',
      passwordHash: 'secret-hash',
      password: 'plain',
      token: 'jwt-token',
      nested: { cvv: '123', ok: true },
    });
    expect(clean).toEqual({
      id: 1,
      email: 'a@b.com',
      nested: { ok: true },
    });
  });

  it('registra edición de precio con antes/después y usuario correcto', async () => {
    await db.transaction(async (tx) => {
      await registrarAuditoria(tx, {
        entidad: 'productos',
        entidadId: 10,
        accion: 'editar',
        actor: { userId: 1, email: 'admin@rosinelda.test', rol: 'admin' },
        antes: { precioCentavos: 250 },
        despues: { precioCentavos: 300 },
      });
    });

    const rows = await db.select().from(schema.auditLog);
    expect(rows).toHaveLength(1);
    expect(rows[0].entidad).toBe('productos');
    expect(rows[0].accion).toBe('editar');
    expect(rows[0].usuarioEmail).toBe('admin@rosinelda.test');
    expect(JSON.parse(rows[0].antes!)).toEqual({ precioCentavos: 250 });
    expect(JSON.parse(rows[0].despues!)).toEqual({ precioCentavos: 300 });
  });

  it('una transacción revertida no deja entrada en audit_log', async () => {
    await expect(
      db.transaction(async (tx) => {
        await registrarAuditoria(tx, {
          entidad: 'productos',
          entidadId: 99,
          accion: 'editar',
          actor: { userId: 1, email: 'admin@rosinelda.test', rol: 'admin' },
          despues: { precioCentavos: 500 },
        });
        throw new Error('Fallo simulado para revertir transacción');
      }),
    ).rejects.toThrow('Fallo simulado');

    const rows = await db.select().from(schema.auditLog);
    expect(rows).toHaveLength(0);
  });

  it('bloquea UPDATE y DELETE sobre audit_log mediante triggers SQLite', async () => {
    await registrarAuditoria(db, {
      entidad: 'usuarios',
      entidadId: 'admin@rosinelda.test',
      accion: 'login_fallido',
      actor: { email: 'admin@rosinelda.test' },
      motivo: 'Contraseña incorrecta',
    });

    const [row] = await db.select().from(schema.auditLog);
    expect(row).toBeDefined();
    expect(row.accion).toBe('login_fallido');

    await expect(
      db
        .update(schema.auditLog)
        .set({ motivo: 'alterado' })
        .where(eq(schema.auditLog.id, row.id)),
    ).rejects.toThrow();

    await expect(
      db.delete(schema.auditLog).where(eq(schema.auditLog.id, row.id)),
    ).rejects.toThrow();
  });

  it('getGuayaquilRangeUtc ubica una venta a las 23:30 hora local en el día correcto', () => {
    // 2026-12-11 23:30 America/Guayaquil (UTC-5) === 2026-12-12T04:30:00.000Z
    const refDate = new Date('2026-12-12T04:30:00.000Z');
    const { startUtc, endUtc } = getGuayaquilRangeUtc('hoy', refDate);
    expect(startUtc).toBe('2026-12-11T05:00:00.000Z');
    expect(endUtc).toBe('2026-12-12T05:00:00.000Z');
    expect(refDate.toISOString() >= startUtc && refDate.toISOString() < endUtc).toBe(true);
  });

  it('soporta consultas con PRAGMA foreign_keys = ON', async () => {
    const res = await db.run(sql`PRAGMA foreign_keys`);
    expect(res).toBeDefined();
  });
});
