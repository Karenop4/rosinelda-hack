# Mapa de Base de Datos · La Rosinelda (Turso / SQLite)

```mermaid
erDiagram
    usuarios ||--o{ ventas : "registra"
    usuarios ||--o{ movimientos_inventario : "ejecuta"
    usuarios ||--o{ intentos_pago : "procesa"
    usuarios ||--o{ facturas : "anula"

    categorias ||--o{ productos : "agrupa"
    productos ||--o{ recetas : "consume"
    insumos ||--o{ recetas : "forma parte de"
    insumos ||--o{ movimientos_inventario : "registra"

    clientes ||--o{ ventas : "compra"
    clientes ||--o{ facturas : "titular"

    ventas ||--|{ venta_detalle : "contiene"
    productos ||--o{ venta_detalle : "vendido en"
    ventas ||--|| facturas : "genera"
    ventas ||--o{ intentos_pago : "asocia"
    ventas ||--o{ movimientos_inventario : "descuenta"
    facturas ||--o{ movimientos_inventario : "devuelve al anular"

    productos ||--o{ promociones : "aplica a"

    usuarios {
        int id PK
        text nombre
        text email UK
        text password_hash
        text rol
        int activo
        text created_at
    }

    categorias {
        int id PK
        text nombre UK
        text tipo
        int orden
        int activo
    }

    productos {
        int id PK
        int categoria_id FK
        text nombre
        text descripcion
        int precio_centavos
        text imagen_url
        int activo
        int destacado
        text created_at
        text updated_at
    }

    insumos {
        int id PK
        text nombre UK
        text unidad
        int stock_actual
        int stock_minimo
        int costo_unitario_centavos
        int activo
    }

    recetas {
        int id PK
        int producto_id FK
        int insumo_id FK
        int cantidad
    }

    movimientos_inventario {
        int id PK
        int insumo_id FK
        text tipo
        int cantidad
        int stock_resultante
        int venta_id FK
        int factura_id FK
        int usuario_id FK
        text nota
        text created_at
    }

    clientes {
        int id PK
        text tipo_identificacion
        text identificacion UK
        text nombre
        text email
        text telefono
        text direccion
        text created_at
    }

    ventas {
        int id PK
        text checkout_id UK
        int usuario_id FK
        int cliente_id FK
        int subtotal_centavos
        int descuento_centavos
        int base_imponible_centavos
        int iva_porcentaje_bp
        int iva_centavos
        int total_centavos
        text forma_pago
        text estado
        text created_at
    }

    venta_detalle {
        int id PK
        int venta_id FK
        int producto_id FK
        text nombre_producto
        int precio_unitario_centavos
        int cantidad
        int total_linea_centavos
    }

    intentos_pago {
        int id PK
        text checkout_id
        int venta_id FK
        text metodo
        int monto_centavos
        text estado
        text motivo_rechazo
        int monto_recibido_centavos
        int vuelto_centavos
        text tarjeta_ultimos4
        text referencia
        int usuario_id FK
        text created_at
    }

    facturas {
        int id PK
        int venta_id FK
        text numero UK
        int secuencial UK
        int cliente_id FK
        int subtotal_centavos
        int descuento_centavos
        int base_imponible_centavos
        int iva_porcentaje_bp
        int iva_centavos
        int total_centavos
        text forma_pago
        text estado
        text motivo_anulacion
        int anulada_por FK
        text anulada_at
        text created_at
    }

    secuencias {
        text nombre PK
        int valor
    }

    promociones {
        int id PK
        text titulo
        text descripcion
        text imagen_url
        int producto_id FK
        text tipo_descuento
        int valor_descuento
        text fecha_inicio
        text fecha_fin
        int activa
        text created_at
    }

    configuracion {
        text clave PK
        text valor
    }
```
