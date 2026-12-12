'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  ShoppingCart,
  Receipt,
  IceCream,
  Package,
  Tag,
  Settings,
  LogOut,
  Menu,
  X,
  Store,
  Users,
  ShieldCheck,
} from 'lucide-react';
import type { SessionPayload } from '@/server/auth/session';
import { cn } from '@/lib/utils';
import { VibeScoopBadge } from '@/components/vibe/vibe-scoop-badge';

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { href: '/panel', label: 'Resumen', icon: LayoutDashboard },
  { href: '/panel/pos', label: 'Punto de Venta', icon: ShoppingCart },
  { href: '/panel/facturas', label: 'Facturas', icon: Receipt },
  { href: '/panel/catalogo', label: 'Catálogo', icon: IceCream, adminOnly: true },
  { href: '/panel/inventario', label: 'Inventario', icon: Package },
  { href: '/panel/promociones', label: 'Promociones', icon: Tag, adminOnly: true },
  { href: '/panel/usuarios', label: 'Empleados', icon: Users, adminOnly: true },
  { href: '/panel/auditoria', label: 'Auditoría', icon: ShieldCheck, adminOnly: true },
  { href: '/panel/configuracion', label: 'Configuración', icon: Settings, adminOnly: true },
];

export function PanelSidebar({
  user,
  lowStockCount = 0,
}: {
  user: SessionPayload;
  lowStockCount?: number;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.adminOnly || user.rol === 'admin',
  );

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-card border-r border-border p-4">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-2">
          <Link
            href="/panel"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 rounded-xl bg-border/45 px-2.5 py-1 border border-border/70"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/vibe/logo.svg" alt="La Rosinelda" className="h-10 w-auto object-contain" />
            <span className="font-bold text-sm tracking-tight">La Rosinelda</span>
          </Link>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="md:hidden p-2 rounded-lg hover:bg-muted"
            aria-label="Cerrar menú"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-1">
          <VibeScoopBadge compact className="w-full justify-center" />
        </div>

        <nav className="space-y-1" aria-label="Navegación principal">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === '/panel'
                ? pathname === '/panel'
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={cn(
                  'flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition',
                  active
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-foreground hover:bg-muted',
                )}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4" />
                  {item.label}
                </span>
                {item.href === '/panel/inventario' && lowStockCount > 0 && (
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-xs font-bold',
                      active
                        ? 'bg-primary-foreground text-primary'
                        : 'bg-destructive text-destructive-foreground',
                    )}
                  >
                    {lowStockCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-border pt-4">
        <Link
          href="/"
          className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition"
        >
          <Store className="h-4 w-4" />
          Ver sitio público
        </Link>

        <div className="rounded-xl bg-muted px-3 py-2.5">
          <p className="text-sm font-semibold truncate">{user.nombre}</p>
          <p className="text-xs text-muted-foreground capitalize">
            Rol: {user.rol === 'admin' ? 'Administrador' : 'Cajero'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 rounded-xl border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-muted transition cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          Cerrar sesión
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Topbar móvil */}
      <div className="md:hidden flex items-center justify-between border-b border-border bg-card px-4 py-3">
        <Link
          href="/panel"
          className="flex items-center gap-2 rounded-xl bg-border/45 px-2 py-1 border border-border/70"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/vibe/logo.svg" alt="La Rosinelda" className="h-9 w-auto object-contain" />
          <span className="font-bold text-sm">La Rosinelda</span>
        </Link>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="p-2 rounded-lg border border-border hover:bg-muted"
          aria-label="Abrir menú"
        >
          <Menu className="h-5 w-5" />
        </button>
      </div>

      {/* Drawer móvil */}
      {open && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="w-72 max-w-[85vw] h-full">{sidebarContent}</div>
          <div
            className="flex-1 bg-black/40"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
        </div>
      )}

      {/* Sidebar desktop */}
      <aside className="hidden md:block w-64 shrink-0 h-screen sticky top-0">
        {sidebarContent}
      </aside>
    </>
  );
}
