import Link from 'next/link';
import { getSessionUser } from '@/server/auth/guard';
import { ShoppingCart, Package, IceCream, Receipt } from 'lucide-react';

export default async function PanelHomePage() {
  const user = await getSessionUser();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
          Hola, {user?.nombre}
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          Panel de gestión de La Rosinelda · Rol activo:{' '}
          <span className="font-semibold text-foreground capitalize">
            {user?.rol === 'admin' ? 'Administrador' : 'Cajero'}
          </span>
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          href="/panel/pos"
          className="rounded-2xl border border-border bg-card p-5 hover:border-primary transition space-y-2"
        >
          <ShoppingCart className="h-6 w-6 text-primary" />
          <h2 className="font-semibold">Punto de Venta</h2>
          <p className="text-xs text-muted-foreground">
            Armar pedidos, cobrar y emitir facturas.
          </p>
        </Link>

        <Link
          href="/panel/facturas"
          className="rounded-2xl border border-border bg-card p-5 hover:border-primary transition space-y-2"
        >
          <Receipt className="h-6 w-6 text-secondary-foreground" />
          <h2 className="font-semibold">Facturas</h2>
          <p className="text-xs text-muted-foreground">
            Consultar e imprimir comprobantes emitidos.
          </p>
        </Link>

        <Link
          href="/panel/inventario"
          className="rounded-2xl border border-border bg-card p-5 hover:border-primary transition space-y-2"
        >
          <Package className="h-6 w-6 text-accent-foreground" />
          <h2 className="font-semibold">Inventario</h2>
          <p className="text-xs text-muted-foreground">
            {user?.rol === 'admin'
              ? 'Gestionar insumos, ingresos y alertas.'
              : 'Consultar stock disponible de insumos.'}
          </p>
        </Link>

        {user?.rol === 'admin' && (
          <Link
            href="/panel/catalogo"
            className="rounded-2xl border border-border bg-card p-5 hover:border-primary transition space-y-2"
          >
            <IceCream className="h-6 w-6 text-primary" />
            <h2 className="font-semibold">Catálogo</h2>
            <p className="text-xs text-muted-foreground">
              Crear, editar productos, precios y recetas.
            </p>
          </Link>
        )}
      </div>
    </div>
  );
}
