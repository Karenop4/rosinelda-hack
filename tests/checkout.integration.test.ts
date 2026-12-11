import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import * as schema from '../src/server/db/schema';
import { ejecutarCheckout } from '../src/server/modules/ventas/ventas.service';
import { anularFactura } from '../src/server/modules/facturas/facturas.service';
import { AppError } from '../src/server/lib/errors';

const migrationSql = fs.readFileSync(
  path.resolve(__dirname, '../drizzle/0000_omniscient_leader.sql'),
  'utf-8',
);

async function createTestDb() {
  const dbPath = path.join(
    os.tmpdir(),
    `rosinelda-test-${Date.now()}-${Math.random().toString(36).slice(2)}.db`,
  );
  const client = createClient({ url: `file:${dbPath}` });
  const statements = migrationSql
    .split('--> statement-breakpoint')
    .map((s) => s.trim())
    .filter(Boolean);

  for (const stmt of statements) {
    await client.execute(stmt);
  }

  const db = drizzle(client, { schema });

  // Datos base para pruebas
  const [user] = await db
    .insert(schema.usuarios)
    .values({
      nombre: 'Cajero Test',
      email: 'cajero@test.local',
      passwordHash: 'hash',
      rol: 'cajero',
      activo: 1,
    })
    .returning();

  await db.insert(schema.clientes).values({
    tipoIdentificacion: 'consumidor_final',
    identificacion: '9999999999999',
    nombre: 'Consumidor final',
  });

  await db.insert(schema.configuracion).values([
    { clave: 'iva_bp', valor: '1500' },
    { clave: 'establecimiento', valor: '001' },
    { clave: 'punto_emision', valor: '001' },
  ]);

  await db.insert(schema.secuencias).values({ nombre: 'factura', valor: 0 });

  const [cat] = await db
    .insert(schema.categorias)
    .values({ nombre: 'Sabores', tipo: 'sabor', orden: 1, activo: 1 })
    .returning();

  const [insumo] = await db
    .insert(schema.insumos)
    .values({
      nombre: 'Helado de Mora',
      unidad: 'g',
      stockActual: 250,
      stockMinimo: 100,
      activo: 1,
    })
    .returning();

  const [producto] = await db
    .insert(schema.productos)
    .values({
      categoriaId: cat.id,
      nombre: 'Helado de Mora',
      descripcion: 'Natural',
      precioCentavos: 200, // $2.00 sin IVA -> con 15% IVA = $2.30 (230c)
      activo: 1,
      destacado: 1,
    })
    .returning();

  await db.insert(schema.recetas).values({
    productoId: producto.id,
    insumoId: insumo.id,
    cantidad: 100, // consume 100g por unidad -> con 250g alcanzan máximo 2 unidades
  });

  return {
    db,
    userId: user.id,
    productoId: producto.id,
    insumoId: insumo.id,
    cleanup: () => {
      client.close();
      if (fs.existsSync(dbPath)) fs.unlinkSync(dbPath);
    },
  };
}

describe('Checkout transaccional — tests de integración', () => {
  let ctx: Awaited<ReturnType<typeof createTestDb>>;

  beforeEach(async () => {
    ctx = await createTestDb();
  });

  afterEach(() => {
    ctx.cleanup();
  });

  it('1) venta exitosa en efectivo deja venta, detalle, factura, pago, movimiento y stock exacto', async () => {
    // 2 unidades x 200c = 400c subtotal; IVA 15% = 60c; total = 460c; paga con 500c -> vuelto 40c
    const res = await ejecutarCheckout(
      {
        checkoutId: 'chk-success-001',
        lineas: [{ productoId: ctx.productoId, cantidad: 2 }],
        pago: { metodo: 'efectivo', montoRecibidoCentavos: 500 },
      },
      ctx.userId,
      ctx.db,
    );

    expect(res.idempotent).toBe(false);
    expect(res.venta.totalCentavos).toBe(460);
    expect(res.vueltoCentavos).toBe(40);
    expect(res.factura.numero).toBe('001-001-000000001');
    expect(res.factura.secuencial).toBe(1);

    const detalles = await ctx.db.select().from(schema.ventaDetalle);
    expect(detalles).toHaveLength(1);
    expect(detalles[0].cantidad).toBe(2);

    const [ins] = await ctx.db.select().from(schema.insumos);
    expect(ins.stockActual).toBe(50); // 250 - 200

    const movs = await ctx.db.select().from(schema.movimientosInventario);
    expect(movs).toHaveLength(1);
    expect(movs[0].tipo).toBe('salida_venta');
    expect(movs[0].cantidad).toBe(-200);
    expect(movs[0].stockResultante).toBe(50);

    const pagos = await ctx.db.select().from(schema.intentosPago);
    expect(pagos).toHaveLength(1);
    expect(pagos[0].estado).toBe('aprobado');
    expect(pagos[0].ventaId).toBe(res.venta.id);
  });

  it('2) pago rechazado (tarjeta 0000) no crea venta ni descuenta stock y sí guarda el intento', async () => {
    await expect(
      ejecutarCheckout(
        {
          checkoutId: 'chk-reject-001',
          lineas: [{ productoId: ctx.productoId, cantidad: 1 }],
          pago: { metodo: 'tarjeta', tarjetaUltimos4: '0000' },
        },
        ctx.userId,
        ctx.db,
      ),
    ).rejects.toMatchObject({
      status: 402,
      code: 'PAGO_RECHAZADO',
    });

    expect(await ctx.db.select().from(schema.ventas)).toHaveLength(0);
    expect(await ctx.db.select().from(schema.facturas)).toHaveLength(0);
    expect(await ctx.db.select().from(schema.movimientosInventario)).toHaveLength(0);

    const [ins] = await ctx.db.select().from(schema.insumos);
    expect(ins.stockActual).toBe(250); // intacto

    const pagos = await ctx.db.select().from(schema.intentosPago);
    expect(pagos).toHaveLength(1);
    expect(pagos[0].estado).toBe('rechazado');
    expect(pagos[0].ventaId).toBeNull();
  });

  it('3) stock insuficiente rechaza con 409 y no deja nada parcial', async () => {
    // 3 unidades requieren 300g, solo hay 250g
    await expect(
      ejecutarCheckout(
        {
          checkoutId: 'chk-nostock-001',
          lineas: [{ productoId: ctx.productoId, cantidad: 3 }],
          pago: { metodo: 'tarjeta', tarjetaUltimos4: '4242' },
        },
        ctx.userId,
        ctx.db,
      ),
    ).rejects.toBeInstanceOf(AppError);

    expect(await ctx.db.select().from(schema.ventas)).toHaveLength(0);
    expect(await ctx.db.select().from(schema.facturas)).toHaveLength(0);
    const [ins] = await ctx.db.select().from(schema.insumos);
    expect(ins.stockActual).toBe(250);
  });

  it('4) dos ventas seguidas generan secuenciales consecutivos y distintos', async () => {
    const v1 = await ejecutarCheckout(
      {
        checkoutId: 'chk-seq-001',
        lineas: [{ productoId: ctx.productoId, cantidad: 1 }],
        pago: { metodo: 'tarjeta', tarjetaUltimos4: '4242' },
      },
      ctx.userId,
      ctx.db,
    );

    const v2 = await ejecutarCheckout(
      {
        checkoutId: 'chk-seq-002',
        lineas: [{ productoId: ctx.productoId, cantidad: 1 }],
        pago: { metodo: 'transferencia', referencia: 'TRF123456' },
      },
      ctx.userId,
      ctx.db,
    );

    expect(v1.factura.numero).toBe('001-001-000000001');
    expect(v2.factura.numero).toBe('001-001-000000002');
    expect(v2.factura.secuencial).toBe(v1.factura.secuencial + 1);
  });

  it('5) el mismo checkoutId enviado dos veces crea una sola venta (idempotencia)', async () => {
    const first = await ejecutarCheckout(
      {
        checkoutId: 'chk-idempotent-001',
        lineas: [{ productoId: ctx.productoId, cantidad: 1 }],
        pago: { metodo: 'tarjeta', tarjetaUltimos4: '9999' },
      },
      ctx.userId,
      ctx.db,
    );

    const second = await ejecutarCheckout(
      {
        checkoutId: 'chk-idempotent-001',
        lineas: [{ productoId: ctx.productoId, cantidad: 1 }],
        pago: { metodo: 'tarjeta', tarjetaUltimos4: '9999' },
      },
      ctx.userId,
      ctx.db,
    );

    expect(first.idempotent).toBe(false);
    expect(second.idempotent).toBe(true);
    expect(second.venta.id).toBe(first.venta.id);
    expect(second.factura.numero).toBe(first.factura.numero);

    expect(await ctx.db.select().from(schema.ventas)).toHaveLength(1);
    const [ins] = await ctx.db.select().from(schema.insumos);
    expect(ins.stockActual).toBe(150); // descontado solo una vez
  });

  it('6) anular una factura devuelve exactamente el stock descontado y marca venta/factura como anuladas', async () => {
    const ventaRes = await ejecutarCheckout(
      {
        checkoutId: 'chk-void-001',
        lineas: [{ productoId: ctx.productoId, cantidad: 2 }],
        pago: { metodo: 'efectivo', montoRecibidoCentavos: 500 },
      },
      ctx.userId,
      ctx.db,
    );

    // Stock bajó de 250 a 50
    let [ins] = await ctx.db.select().from(schema.insumos);
    expect(ins.stockActual).toBe(50);

    const anulada = await anularFactura(
      ventaRes.factura.id,
      'Cliente solicitó cancelación del pedido',
      ctx.userId,
      ctx.db,
    );

    expect(anulada.estado).toBe('anulada');
    expect(anulada.motivoAnulacion).toBe('Cliente solicitó cancelación del pedido');

    // Stock vuelve exactamente a 250
    [ins] = await ctx.db.select().from(schema.insumos);
    expect(ins.stockActual).toBe(250);

    const [ventaRow] = await ctx.db.select().from(schema.ventas);
    expect(ventaRow.estado).toBe('anulada');

    const movs = await ctx.db.select().from(schema.movimientosInventario);
    expect(movs).toHaveLength(2);
    expect(movs[1].tipo).toBe('devolucion_anulacion');
    expect(movs[1].cantidad).toBe(200);
    expect(movs[1].stockResultante).toBe(250);

    // No se puede anular dos veces
    await expect(
      anularFactura(ventaRes.factura.id, 'Segundo intento de anulación', ctx.userId, ctx.db),
    ).rejects.toMatchObject({ status: 409, code: 'ALREADY_VOIDED' });
  });
});
