import type { Metadata } from 'next';
import { asc, eq } from 'drizzle-orm';
import { db } from '@/server/db/client';
import { categorias, configuracion, productos } from '@/server/db/schema';
import { formatearDinero, precioConIvaCentavos } from '@/lib/money';
import { PublicShell } from '@/components/public/public-shell';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Menú · La Rosinelda',
  description:
    'Explora todos los sabores artesanales, copas, conos, toppings, bebidas y cafetería de La Rosinelda en Ibarra.',
};

export default async function MenuPage() {
  const [cats, prods, cfgRows] = await Promise.all([
    db
      .select()
      .from(categorias)
      .where(eq(categorias.activo, 1))
      .orderBy(asc(categorias.orden), asc(categorias.nombre)),
    db
      .select()
      .from(productos)
      .where(eq(productos.activo, 1))
      .orderBy(asc(productos.nombre)),
    db.select().from(configuracion),
  ]);

  const cfg = new Map(cfgRows.map((c) => [c.clave, c.valor]));
  const ivaBp = Number(cfg.get('iva_bp') ?? '1500');

  return (
    <PublicShell>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-12">
        <div className="space-y-2">
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">
            Nuestro Menú
          </h1>
          <p className="text-muted-foreground text-sm md:text-base">
            Catálogo actualizado en vivo desde La Rosinelda · Todos los precios incluyen IVA (
            {(ivaBp / 100).toFixed(0)}%).
          </p>
        </div>

        {cats.map((cat) => {
          const items = prods.filter((p) => p.categoriaId === cat.id);
          if (items.length === 0) return null;
          return (
            <section key={cat.id} className="space-y-4">
              <h2 className="text-2xl font-bold border-b border-border pb-2">
                {cat.nombre}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {items.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-2xl border border-border bg-card overflow-hidden flex flex-col"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={p.imagenUrl || '/vibe/placeholder-helado.svg'}
                      alt={p.nombre}
                      className="w-full h-40 object-cover bg-muted"
                    />
                    <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                      <div>
                        <h3 className="font-bold">{p.nombre}</h3>
                        <p className="text-xs text-muted-foreground mt-1">
                          {p.descripcion}
                        </p>
                      </div>
                      <div className="pt-1">
                        <p className="text-lg font-extrabold text-primary">
                          {formatearDinero(p.precioCentavos)}{' '}
                          <span className="text-xs font-normal text-muted-foreground">
                            + IVA ({(ivaBp / 100).toFixed(0)}%)
                          </span>
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Ref. unidad con IVA:{' '}
                          {formatearDinero(precioConIvaCentavos(p.precioCentavos, ivaBp))}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </PublicShell>
  );
}
