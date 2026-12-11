CREATE TABLE `categorias` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`nombre` text NOT NULL,
	`tipo` text NOT NULL,
	`orden` integer DEFAULT 0 NOT NULL,
	`activo` integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `categorias_nombre_unique` ON `categorias` (`nombre`);--> statement-breakpoint
CREATE TABLE `clientes` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`tipo_identificacion` text NOT NULL,
	`identificacion` text NOT NULL,
	`nombre` text NOT NULL,
	`email` text,
	`telefono` text,
	`direccion` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `clientes_identificacion_unique` ON `clientes` (`identificacion`);--> statement-breakpoint
CREATE TABLE `configuracion` (
	`clave` text PRIMARY KEY NOT NULL,
	`valor` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `facturas` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`venta_id` integer NOT NULL,
	`numero` text NOT NULL,
	`secuencial` integer NOT NULL,
	`cliente_id` integer NOT NULL,
	`subtotal_centavos` integer NOT NULL,
	`descuento_centavos` integer DEFAULT 0 NOT NULL,
	`base_imponible_centavos` integer NOT NULL,
	`iva_porcentaje_bp` integer NOT NULL,
	`iva_centavos` integer NOT NULL,
	`total_centavos` integer NOT NULL,
	`forma_pago` text NOT NULL,
	`estado` text DEFAULT 'emitida' NOT NULL,
	`motivo_anulacion` text,
	`anulada_por` integer,
	`anulada_at` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`venta_id`) REFERENCES `ventas`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`cliente_id`) REFERENCES `clientes`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`anulada_por`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `facturas_venta_id_unique` ON `facturas` (`venta_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `facturas_numero_unique` ON `facturas` (`numero`);--> statement-breakpoint
CREATE UNIQUE INDEX `facturas_secuencial_unique` ON `facturas` (`secuencial`);--> statement-breakpoint
CREATE TABLE `insumos` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`nombre` text NOT NULL,
	`unidad` text NOT NULL,
	`stock_actual` integer DEFAULT 0 NOT NULL,
	`stock_minimo` integer DEFAULT 0 NOT NULL,
	`costo_unitario_centavos` integer,
	`activo` integer DEFAULT 1 NOT NULL,
	CONSTRAINT "chk_insumos_stock_actual_non_negative" CHECK("insumos"."stock_actual" >= 0),
	CONSTRAINT "chk_insumos_stock_minimo_non_negative" CHECK("insumos"."stock_minimo" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `insumos_nombre_unique` ON `insumos` (`nombre`);--> statement-breakpoint
CREATE TABLE `intentos_pago` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`checkout_id` text NOT NULL,
	`venta_id` integer,
	`metodo` text NOT NULL,
	`monto_centavos` integer NOT NULL,
	`estado` text NOT NULL,
	`motivo_rechazo` text,
	`monto_recibido_centavos` integer,
	`vuelto_centavos` integer,
	`tarjeta_ultimos4` text,
	`referencia` text,
	`usuario_id` integer NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`venta_id`) REFERENCES `ventas`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `idx_intentos_pago_checkout_id` ON `intentos_pago` (`checkout_id`);--> statement-breakpoint
CREATE TABLE `movimientos_inventario` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`insumo_id` integer NOT NULL,
	`tipo` text NOT NULL,
	`cantidad` integer NOT NULL,
	`stock_resultante` integer NOT NULL,
	`venta_id` integer,
	`factura_id` integer,
	`usuario_id` integer NOT NULL,
	`nota` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`insumo_id`) REFERENCES `insumos`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`venta_id`) REFERENCES `ventas`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`factura_id`) REFERENCES `facturas`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `idx_movimientos_insumo_created` ON `movimientos_inventario` (`insumo_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `productos` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`categoria_id` integer NOT NULL,
	`nombre` text NOT NULL,
	`descripcion` text DEFAULT '' NOT NULL,
	`precio_centavos` integer NOT NULL,
	`imagen_url` text,
	`activo` integer DEFAULT 1 NOT NULL,
	`destacado` integer DEFAULT 0 NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`categoria_id`) REFERENCES `categorias`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `idx_productos_categoria_activo` ON `productos` (`categoria_id`,`activo`);--> statement-breakpoint
CREATE TABLE `promociones` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`titulo` text NOT NULL,
	`descripcion` text NOT NULL,
	`imagen_url` text,
	`producto_id` integer,
	`tipo_descuento` text DEFAULT 'ninguno' NOT NULL,
	`valor_descuento` integer DEFAULT 0 NOT NULL,
	`fecha_inicio` text NOT NULL,
	`fecha_fin` text NOT NULL,
	`activa` integer DEFAULT 1 NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`producto_id`) REFERENCES `productos`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `recetas` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`producto_id` integer NOT NULL,
	`insumo_id` integer NOT NULL,
	`cantidad` integer NOT NULL,
	FOREIGN KEY (`producto_id`) REFERENCES `productos`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`insumo_id`) REFERENCES `insumos`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "chk_recetas_cantidad_positive" CHECK("recetas"."cantidad" > 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_recetas_producto_insumo` ON `recetas` (`producto_id`,`insumo_id`);--> statement-breakpoint
CREATE TABLE `secuencias` (
	`nombre` text PRIMARY KEY NOT NULL,
	`valor` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `usuarios` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`nombre` text NOT NULL,
	`email` text NOT NULL,
	`password_hash` text NOT NULL,
	`rol` text NOT NULL,
	`activo` integer DEFAULT 1 NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `usuarios_email_unique` ON `usuarios` (`email`);--> statement-breakpoint
CREATE TABLE `venta_detalle` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`venta_id` integer NOT NULL,
	`producto_id` integer NOT NULL,
	`nombre_producto` text NOT NULL,
	`precio_unitario_centavos` integer NOT NULL,
	`cantidad` integer NOT NULL,
	`total_linea_centavos` integer NOT NULL,
	FOREIGN KEY (`venta_id`) REFERENCES `ventas`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`producto_id`) REFERENCES `productos`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `idx_venta_detalle_venta_id` ON `venta_detalle` (`venta_id`);--> statement-breakpoint
CREATE INDEX `idx_venta_detalle_producto_id` ON `venta_detalle` (`producto_id`);--> statement-breakpoint
CREATE TABLE `ventas` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`checkout_id` text NOT NULL,
	`usuario_id` integer NOT NULL,
	`cliente_id` integer NOT NULL,
	`subtotal_centavos` integer NOT NULL,
	`descuento_centavos` integer DEFAULT 0 NOT NULL,
	`base_imponible_centavos` integer NOT NULL,
	`iva_porcentaje_bp` integer NOT NULL,
	`iva_centavos` integer NOT NULL,
	`total_centavos` integer NOT NULL,
	`forma_pago` text NOT NULL,
	`estado` text DEFAULT 'completada' NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`cliente_id`) REFERENCES `clientes`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `ventas_checkout_id_unique` ON `ventas` (`checkout_id`);--> statement-breakpoint
CREATE INDEX `idx_ventas_created_at` ON `ventas` (`created_at`);--> statement-breakpoint
CREATE INDEX `idx_ventas_estado` ON `ventas` (`estado`);