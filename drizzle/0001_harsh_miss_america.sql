CREATE TABLE `audit_log` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`entidad` text NOT NULL,
	`entidad_id` text,
	`accion` text NOT NULL,
	`usuario_id` integer,
	`usuario_email` text,
	`rol` text,
	`antes` text,
	`despues` text,
	`motivo` text,
	`request_id` text,
	`ip` text,
	`user_agent` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `idx_audit_log_created_at` ON `audit_log` (`created_at`);--> statement-breakpoint
CREATE INDEX `idx_audit_log_entidad` ON `audit_log` (`entidad`,`entidad_id`);--> statement-breakpoint
CREATE INDEX `idx_audit_log_usuario` ON `audit_log` (`usuario_id`);--> statement-breakpoint
CREATE INDEX `idx_audit_log_accion` ON `audit_log` (`accion`);--> statement-breakpoint
CREATE TABLE `login_attempts` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`clave` text NOT NULL,
	`ip` text,
	`email` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_login_attempts_clave_created` ON `login_attempts` (`clave`,`created_at`);--> statement-breakpoint
ALTER TABLE `categorias` ADD `created_at` text;--> statement-breakpoint
ALTER TABLE `categorias` ADD `updated_at` text;--> statement-breakpoint
ALTER TABLE `categorias` ADD `created_by` integer;--> statement-breakpoint
ALTER TABLE `categorias` ADD `updated_by` integer;--> statement-breakpoint
ALTER TABLE `clientes` ADD `updated_at` text;--> statement-breakpoint
ALTER TABLE `clientes` ADD `created_by` integer;--> statement-breakpoint
ALTER TABLE `clientes` ADD `updated_by` integer;--> statement-breakpoint
ALTER TABLE `configuracion` ADD `updated_at` text;--> statement-breakpoint
ALTER TABLE `configuracion` ADD `updated_by` integer;--> statement-breakpoint
ALTER TABLE `insumos` ADD `created_at` text;--> statement-breakpoint
ALTER TABLE `insumos` ADD `updated_at` text;--> statement-breakpoint
ALTER TABLE `insumos` ADD `created_by` integer;--> statement-breakpoint
ALTER TABLE `insumos` ADD `updated_by` integer;--> statement-breakpoint
ALTER TABLE `productos` ADD `created_by` integer;--> statement-breakpoint
ALTER TABLE `productos` ADD `updated_by` integer;--> statement-breakpoint
ALTER TABLE `promociones` ADD `updated_at` text;--> statement-breakpoint
ALTER TABLE `promociones` ADD `created_by` integer;--> statement-breakpoint
ALTER TABLE `promociones` ADD `updated_by` integer;--> statement-breakpoint
ALTER TABLE `recetas` ADD `created_at` text;--> statement-breakpoint
ALTER TABLE `recetas` ADD `updated_at` text;--> statement-breakpoint
ALTER TABLE `recetas` ADD `created_by` integer;--> statement-breakpoint
ALTER TABLE `recetas` ADD `updated_by` integer;--> statement-breakpoint
ALTER TABLE `usuarios` ADD `updated_at` text;--> statement-breakpoint
ALTER TABLE `usuarios` ADD `created_by` integer;--> statement-breakpoint
ALTER TABLE `usuarios` ADD `updated_by` integer;--> statement-breakpoint
CREATE INDEX `idx_ventas_estado_created` ON `ventas` (`estado`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_ventas_usuario_created` ON `ventas` (`usuario_id`,`created_at`);
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS `trg_audit_log_no_update`
BEFORE UPDATE ON `audit_log`
BEGIN
  SELECT RAISE(ABORT, 'audit_log es inmutable: UPDATE prohibido');
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS `trg_audit_log_no_delete`
BEFORE DELETE ON `audit_log`
BEGIN
  SELECT RAISE(ABORT, 'audit_log es inmutable: DELETE prohibido');
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS `trg_movimientos_no_update`
BEFORE UPDATE ON `movimientos_inventario`
BEGIN
  SELECT RAISE(ABORT, 'movimientos_inventario es inmutable: UPDATE prohibido');
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS `trg_movimientos_no_delete`
BEFORE DELETE ON `movimientos_inventario`
BEGIN
  SELECT RAISE(ABORT, 'movimientos_inventario es inmutable: DELETE prohibido');
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS `trg_intentos_pago_no_update`
BEFORE UPDATE ON `intentos_pago`
BEGIN
  SELECT RAISE(ABORT, 'intentos_pago es inmutable: UPDATE prohibido');
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS `trg_intentos_pago_no_delete`
BEFORE DELETE ON `intentos_pago`
BEGIN
  SELECT RAISE(ABORT, 'intentos_pago es inmutable: DELETE prohibido');
END;
