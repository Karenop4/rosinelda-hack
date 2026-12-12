import Link from 'next/link';
import { and, asc, desc, eq, gte, lte, sql } from 'drizzle-orm';
import { Sparkles, ArrowRight, MessageCircle, Tag } from 'lucide-react';
import { db } from '@/server/db/client';
import {
  categorias,
  configuracion,
  productos,
  promociones,
  ventaDetalle,
  ventas,
} from '@/server/db/schema';
import { formatearDinero, precioConIvaCentavos } from '@/lib/money';
import { getGuayaquilDayRangeUtc, getGuayaquilRangeUtc } from '@/server/lib/time';
import { PublicShell } from '@/components/public/public-shell';
import { VibeScoopBadge } from '@/components/vibe/vibe-scoop-badge';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const { dateLabel } = getGuayaquilDayRangeUtc();
  const { startUtc: sevenDaysAgo } = getGuayaquilRangeUtc('7d');

  const [cfgRows, destacados, promosVigentes, heladoDiaRows] = await Promise.all([
    db.select().from(configuracion),
    db
      .select()
      .from(productos)
      .where(and(eq(productos.activo, 1), eq(productos.destacado, 1)))
      .orderBy(asc(productos.nombre))
      .limit(6),
    db
      .select()
      .from(promociones)
      .where(
        and(
          eq(promociones.activa, 1),
          lte(promociones.fechaInicio, dateLabel),
          gte(promociones.fechaFin, dateLabel),
        ),
      )
      .orderBy(desc(promociones.createdAt))
      .limit(3),
    db
      .select({
        id: productos.id,
        nombre: productos.nombre,
        descripcion: productos.descripcion,
        precioCentavos: productos.precioCentavos,
        imagenUrl: productos.imagenUrl,
        unidades: sql<number>`sum(${ventaDetalle.cantidad})`,
      })
      .from(ventaDetalle)
      .innerJoin(ventas, eq(ventaDetalle.ventaId, ventas.id))
      .innerJoin(productos, eq(ventaDetalle.productoId, productos.id))
      .innerJoin(categorias, eq(productos.categoriaId, categorias.id))
      .where(
        and(
          eq(ventas.estado, 'completada'),
          gte(ventas.createdAt, sevenDaysAgo),
          eq(categorias.tipo, 'sabor'),
          eq(productos.activo, 1),
        ),
      )
      .groupBy(productos.id)
      .orderBy(desc(sql`sum(${ventaDetalle.cantidad})`))
      .limit(1),
  ]);

  const cfg = new Map(cfgRows.map((c) => [c.clave, c.valor]));
  const ivaBp = Number(cfg.get('iva_bp') ?? '1500');
  const historia =
    cfg.get('historia') ||
    'Heladería, frutería y cafetería artesanal de Ibarra desde 1988. 100 % naturales con frutas frescas.';
  const whatsapp = cfg.get('whatsapp') || '593991234567';
  const heroImageUrl = cfg.get('hero_image_url') || null;
  const heroVideoUrl = cfg.get('hero_video_url') || null;
  const manualProdId = Number(cfg.get('producto_del_dia_id') || '0');
  let heladoDelDia: {
    id: number;
    nombre: string;
    descripcion: string;
    precioCentavos: number;
    imagenUrl: string | null;
  } | null = heladoDiaRows[0] ?? null;

  if (Number.isInteger(manualProdId) && manualProdId > 0) {
    const [manualRow] = await db
      .select({
        id: productos.id,
        nombre: productos.nombre,
        descripcion: productos.descripcion,
        precioCentavos: productos.precioCentavos,
        imagenUrl: productos.imagenUrl,
      })
      .from(productos)
      .where(and(eq(productos.id, manualProdId), eq(productos.activo, 1)))
      .limit(1);
    if (manualRow) heladoDelDia = manualRow;
  }

  return (
    <PublicShell>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary/10 via-background to-secondary/15 border-b border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 md:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <VibeScoopBadge />
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight leading-tight">
              Helados artesanales <span className="text-primary">100 % naturales</span>
            </h1>
            <p className="text-base md:text-lg text-muted-foreground max-w-xl">
              {historia}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/menu"
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-sm font-bold text-primary-foreground shadow-sm hover:opacity-90 transition"
              >
                Explorar el Menú
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href={`https://wa.me/${whatsapp}?text=${encodeURIComponent('Hola La Rosinelda, quiero hacer un pedido 🍦')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-6 py-3.5 text-sm font-semibold hover:bg-muted transition"
              >
                <MessageCircle className="h-4 w-4 text-primary" />
                Pedir por WhatsApp
              </a>
            </div>
          </div>

          {/* Video promocional / Helado del día */}
          <div className="lg:col-span-5 space-y-4">
            {heroVideoUrl && (
              <div className="rounded-3xl border border-border bg-card overflow-hidden shadow-md">
                <video
                  src={heroVideoUrl}
                  poster={heroImageUrl ?? undefined}
                  autoPlay
                  muted
                  loop
                  playsInline
                  className="w-full aspect-video object-cover"
                />
              </div>
            )}
            <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
                  <Sparkles className="h-3.5 w-3.5" />
                  Helado del día
                </span>
                <span className="text-xs text-muted-foreground">Favorito de la semana</span>
              </div>

              {heladoDelDia ? (
                <div className="flex items-center gap-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={heladoDelDia.imagenUrl || '/vibe/placeholder-helado.svg'}
                    alt={heladoDelDia.nombre}
                    className="h-24 w-24 rounded-2xl object-cover bg-muted shrink-0"
                  />
                  <div className="space-y-1">
                    <h2 className="text-xl font-bold">{heladoDelDia.nombre}</h2>
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      {heladoDelDia.descripcion}
                    </p>
                    <p className="text-lg font-extrabold text-primary">
                      {formatearDinero(
                        precioConIvaCentavos(heladoDelDia.precioCentavos, ivaBp),
                      )}{' '}
                      <span className="text-[11px] font-normal text-muted-foreground">
                        IVA inc.
                      </span>
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/vibe/placeholder-helado.svg"
                    alt="Copa Rosinelda"
                    className="h-24 w-24 rounded-2xl object-cover bg-muted shrink-0"
                  />
                  <div>
                    <h2 className="text-xl font-bold">Copa Rosinelda</h2>
                    <p className="text-xs text-muted-foreground">
                      Nuestra especialidad de la casa con fruta fresca y crema chantilly.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Productos destacados */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight">
              Favoritos de La Rosinelda
            </h2>
            <p className="text-sm text-muted-foreground">
              Precios finales con IVA ({(ivaBp / 100).toFixed(0)}%) incluido.
            </p>
          </div>
          <Link href="/menu" className="text-sm font-semibold text-primary hover:underline">
            Ver todo el menú →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {destacados.map((p) => (
            <div
              key={p.id}
              className="rounded-2xl border border-border bg-card overflow-hidden hover:shadow-md transition flex flex-col"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={p.imagenUrl || '/vibe/placeholder-helado.svg'}
                alt={p.nombre}
                className="w-full h-44 object-cover bg-muted"
              />
              <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                <div>
                  <h3 className="font-bold text-base">{p.nombre}</h3>
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                    {p.descripcion}
                  </p>
                </div>
                <p className="text-lg font-extrabold text-primary pt-1">
                  {formatearDinero(precioConIvaCentavos(p.precioCentavos, ivaBp))}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Promociones vigentes */}
      {promosVigentes.length > 0 && (
        <section className="bg-muted/40 border-y border-border">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 space-y-6">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">Promociones Vigentes</h2>
                <p className="text-sm text-muted-foreground">
                  Ofertas activas disponibles en nuestro local de Ibarra.
                </p>
              </div>
              <Link
                href="/promociones"
                className="text-sm font-semibold text-primary hover:underline"
              >
                Ver todas →
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {promosVigentes.map((promo) => (
                <div
                  key={promo.id}
                  className="rounded-2xl border border-border bg-card p-5 space-y-2"
                >
                  <span className="inline-flex items-center gap-1 rounded-full bg-accent/40 px-2.5 py-0.5 text-xs font-bold text-accent-foreground">
                    <Tag className="h-3 w-3" />
                    Vigente hasta {promo.fechaFin}
                  </span>
                  <h3 className="font-bold text-base">{promo.titulo}</h3>
                  <p className="text-sm text-muted-foreground">{promo.descripcion}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </PublicShell>
  );
}
