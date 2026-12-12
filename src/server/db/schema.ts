import { sql } from 'drizzle-orm';
import {
  sqliteTable,
  integer,
  text,
  index,
  uniqueIndex,
  check,
} from 'drizzle-orm/sqlite-core';

export const usuarios = sqliteTable('usuarios', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  nombre: text('nombre').notNull(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  rol: text('rol', { enum: ['admin', 'cajero'] }).notNull(),
  activo: integer('activo').notNull().default(1),
  createdAt: text('created_at')
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at'),
  createdBy: integer('created_by'),
  updatedBy: integer('updated_by'),
});

export const categorias = sqliteTable('categorias', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  nombre: text('nombre').notNull().unique(),
  tipo: text('tipo', {
    enum: ['sabor', 'cono', 'copa', 'topping', 'bebida', 'otro'],
  }).notNull(),
  orden: integer('orden').notNull().default(0),
  activo: integer('activo').notNull().default(1),
  createdAt: text('created_at'),
  updatedAt: text('updated_at'),
  createdBy: integer('created_by'),
  updatedBy: integer('updated_by'),
});

export const productos = sqliteTable(
  'productos',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    categoriaId: integer('categoria_id')
      .notNull()
      .references(() => categorias.id),
    nombre: text('nombre').notNull(),
    descripcion: text('descripcion').notNull().default(''),
    precioCentavos: integer('precio_centavos').notNull(),
    imagenUrl: text('imagen_url'),
    activo: integer('activo').notNull().default(1),
    destacado: integer('destacado').notNull().default(0),
    createdAt: text('created_at')
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text('updated_at')
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    createdBy: integer('created_by'),
    updatedBy: integer('updated_by'),
  },
  (table) => [index('idx_productos_categoria_activo').on(table.categoriaId, table.activo)],
);

export const insumos = sqliteTable(
  'insumos',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    nombre: text('nombre').notNull().unique(),
    unidad: text('unidad', { enum: ['g', 'ml', 'unidad'] }).notNull(),
    stockActual: integer('stock_actual').notNull().default(0),
    stockMinimo: integer('stock_minimo').notNull().default(0),
    costoUnitarioCentavos: integer('costo_unitario_centavos'),
    activo: integer('activo').notNull().default(1),
    createdAt: text('created_at'),
    updatedAt: text('updated_at'),
    createdBy: integer('created_by'),
    updatedBy: integer('updated_by'),
  },
  (table) => [
    check('chk_insumos_stock_actual_non_negative', sql`${table.stockActual} >= 0`),
    check('chk_insumos_stock_minimo_non_negative', sql`${table.stockMinimo} >= 0`),
  ],
);

export const recetas = sqliteTable(
  'recetas',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    productoId: integer('producto_id')
      .notNull()
      .references(() => productos.id, { onDelete: 'cascade' }),
    insumoId: integer('insumo_id')
      .notNull()
      .references(() => insumos.id),
    cantidad: integer('cantidad').notNull(),
    createdAt: text('created_at'),
    updatedAt: text('updated_at'),
    createdBy: integer('created_by'),
    updatedBy: integer('updated_by'),
  },
  (table) => [
    uniqueIndex('uq_recetas_producto_insumo').on(table.productoId, table.insumoId),
    check('chk_recetas_cantidad_positive', sql`${table.cantidad} > 0`),
  ],
);

export const clientes = sqliteTable('clientes', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  tipoIdentificacion: text('tipo_identificacion', {
    enum: ['cedula', 'ruc', 'consumidor_final'],
  }).notNull(),
  identificacion: text('identificacion').notNull().unique(),
  nombre: text('nombre').notNull(),
  email: text('email'),
  telefono: text('telefono'),
  direccion: text('direccion'),
  createdAt: text('created_at')
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at'),
  createdBy: integer('created_by'),
  updatedBy: integer('updated_by'),
});

export const ventas = sqliteTable(
  'ventas',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    checkoutId: text('checkout_id').notNull().unique(),
    usuarioId: integer('usuario_id')
      .notNull()
      .references(() => usuarios.id),
    clienteId: integer('cliente_id')
      .notNull()
      .references(() => clientes.id),
    subtotalCentavos: integer('subtotal_centavos').notNull(),
    descuentoCentavos: integer('descuento_centavos').notNull().default(0),
    baseImponibleCentavos: integer('base_imponible_centavos').notNull(),
    ivaPorcentajeBp: integer('iva_porcentaje_bp').notNull(),
    ivaCentavos: integer('iva_centavos').notNull(),
    totalCentavos: integer('total_centavos').notNull(),
    formaPago: text('forma_pago', {
      enum: ['efectivo', 'tarjeta', 'transferencia'],
    }).notNull(),
    estado: text('estado', { enum: ['completada', 'anulada'] })
      .notNull()
      .default('completada'),
    createdAt: text('created_at')
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index('idx_ventas_created_at').on(table.createdAt),
    index('idx_ventas_estado').on(table.estado),
    index('idx_ventas_estado_created').on(table.estado, table.createdAt),
    index('idx_ventas_usuario_created').on(table.usuarioId, table.createdAt),
  ],
);

export const ventaDetalle = sqliteTable(
  'venta_detalle',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    ventaId: integer('venta_id')
      .notNull()
      .references(() => ventas.id),
    productoId: integer('producto_id')
      .notNull()
      .references(() => productos.id),
    nombreProducto: text('nombre_producto').notNull(),
    precioUnitarioCentavos: integer('precio_unitario_centavos').notNull(),
    cantidad: integer('cantidad').notNull(),
    totalLineaCentavos: integer('total_linea_centavos').notNull(),
  },
  (table) => [
    index('idx_venta_detalle_venta_id').on(table.ventaId),
    index('idx_venta_detalle_producto_id').on(table.productoId),
  ],
);

export const facturas = sqliteTable('facturas', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  ventaId: integer('venta_id')
    .notNull()
    .unique()
    .references(() => ventas.id),
  numero: text('numero').notNull().unique(),
  secuencial: integer('secuencial').notNull().unique(),
  clienteId: integer('cliente_id')
    .notNull()
    .references(() => clientes.id),
  subtotalCentavos: integer('subtotal_centavos').notNull(),
  descuentoCentavos: integer('descuento_centavos').notNull().default(0),
  baseImponibleCentavos: integer('base_imponible_centavos').notNull(),
  ivaPorcentajeBp: integer('iva_porcentaje_bp').notNull(),
  ivaCentavos: integer('iva_centavos').notNull(),
  totalCentavos: integer('total_centavos').notNull(),
  formaPago: text('forma_pago', {
    enum: ['efectivo', 'tarjeta', 'transferencia'],
  }).notNull(),
  estado: text('estado', { enum: ['emitida', 'anulada'] })
    .notNull()
    .default('emitida'),
  motivoAnulacion: text('motivo_anulacion'),
  anuladaPor: integer('anulada_por').references(() => usuarios.id),
  anuladaAt: text('anulada_at'),
  createdAt: text('created_at')
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});

export const movimientosInventario = sqliteTable(
  'movimientos_inventario',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    insumoId: integer('insumo_id')
      .notNull()
      .references(() => insumos.id),
    tipo: text('tipo', {
      enum: ['ingreso', 'salida_venta', 'devolucion_anulacion', 'ajuste'],
    }).notNull(),
    cantidad: integer('cantidad').notNull(),
    stockResultante: integer('stock_resultante').notNull(),
    ventaId: integer('venta_id').references(() => ventas.id),
    facturaId: integer('factura_id').references(() => facturas.id),
    usuarioId: integer('usuario_id')
      .notNull()
      .references(() => usuarios.id),
    nota: text('nota'),
    createdAt: text('created_at')
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index('idx_movimientos_insumo_created').on(table.insumoId, table.createdAt),
  ],
);

export const intentosPago = sqliteTable(
  'intentos_pago',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    checkoutId: text('checkout_id').notNull(),
    ventaId: integer('venta_id').references(() => ventas.id),
    metodo: text('metodo', {
      enum: ['efectivo', 'tarjeta', 'transferencia'],
    }).notNull(),
    montoCentavos: integer('monto_centavos').notNull(),
    estado: text('estado', { enum: ['aprobado', 'rechazado'] }).notNull(),
    motivoRechazo: text('motivo_rechazo'),
    montoRecibidoCentavos: integer('monto_recibido_centavos'),
    vueltoCentavos: integer('vuelto_centavos'),
    tarjetaUltimos4: text('tarjeta_ultimos4'),
    referencia: text('referencia'),
    usuarioId: integer('usuario_id')
      .notNull()
      .references(() => usuarios.id),
    createdAt: text('created_at')
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index('idx_intentos_pago_checkout_id').on(table.checkoutId)],
);

export const secuencias = sqliteTable('secuencias', {
  nombre: text('nombre').primaryKey(),
  valor: integer('valor').notNull().default(0),
});

export const promociones = sqliteTable('promociones', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  titulo: text('titulo').notNull(),
  descripcion: text('descripcion').notNull(),
  imagenUrl: text('imagen_url'),
  productoId: integer('producto_id').references(() => productos.id),
  tipoDescuento: text('tipo_descuento', {
    enum: ['porcentaje', 'monto', 'ninguno'],
  })
    .notNull()
    .default('ninguno'),
  valorDescuento: integer('valor_descuento').notNull().default(0),
  fechaInicio: text('fecha_inicio').notNull(),
  fechaFin: text('fecha_fin').notNull(),
  activa: integer('activa').notNull().default(1),
  createdAt: text('created_at')
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at'),
  createdBy: integer('created_by'),
  updatedBy: integer('updated_by'),
});

export const configuracion = sqliteTable('configuracion', {
  clave: text('clave').primaryKey(),
  valor: text('valor').notNull(),
  updatedAt: text('updated_at'),
  updatedBy: integer('updated_by'),
});

export const auditLog = sqliteTable(
  'audit_log',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    entidad: text('entidad').notNull(),
    entidadId: text('entidad_id'),
    accion: text('accion', {
      enum: [
        'crear',
        'editar',
        'desactivar',
        'anular',
        'login',
        'login_fallido',
        'logout',
        'ingreso_stock',
        'ajuste_stock',
        'cambio_configuracion',
      ],
    }).notNull(),
    usuarioId: integer('usuario_id').references(() => usuarios.id),
    usuarioEmail: text('usuario_email'),
    rol: text('rol'),
    antes: text('antes'),
    despues: text('despues'),
    motivo: text('motivo'),
    requestId: text('request_id'),
    ip: text('ip'),
    userAgent: text('user_agent'),
    createdAt: text('created_at')
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index('idx_audit_log_created_at').on(table.createdAt),
    index('idx_audit_log_entidad').on(table.entidad, table.entidadId),
    index('idx_audit_log_usuario').on(table.usuarioId),
    index('idx_audit_log_accion').on(table.accion),
  ],
);

export const loginAttempts = sqliteTable(
  'login_attempts',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    clave: text('clave').notNull(),
    ip: text('ip'),
    email: text('email'),
    createdAt: text('created_at')
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index('idx_login_attempts_clave_created').on(table.clave, table.createdAt)],
);
