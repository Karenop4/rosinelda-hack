import type { Metadata } from 'next';
import { and, desc, eq, gte, lte } from 'drizzle-orm';
import { Tag } from 'lucide-react';
import { db } from '@/server/db/client';
import { promociones } from '@/server/db/schema';
import { getGuayaquilDayRangeUtc } from '@/server/lib/time';
import { PublicShell } from '@/components/public/public-shell';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Promociones · La Rosinelda',
  description:
    'Descubre las promociones y ofertas vigentes hoy en La Rosinelda, Ibarra.',
};

function formatFechaEs(isoDate: string): string {
  const d = new Date(`${isoDate}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('es-EC', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export default async function PromocionesPublicPage() {
  const { dateLabel } = getGuayaquilDayRangeUtc();
  const promos = await db
    .select()
    .from(promociones)
    .where(
      and(
        eq(promociones.activa, 1),
        lte(promociones.fechaInicio, dateLabel),
        gte(promociones.fechaFin, dateLabel),
      ),
    )
    .orderBy(desc(promociones.createdAt));

  return (
    <PublicShell>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">
            Promociones Vigentes
          </h1>
          <p className="text-muted-foreground text-sm md:text-base mt-1">
            Disfruta nuestras ofertas activas hoy ({dateLabel}).
          </p>
        </div>

        {promos.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-12 text-center text-muted-foreground">
            No hay promociones activas en este momento. ¡Vuelve pronto!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {promos.map((p) => (
              <div
                key={p.id}
                className="rounded-2xl border border-border bg-card overflow-hidden flex flex-col"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={p.imagenUrl || '/vibe/placeholder-helado.svg'}
                  alt={p.titulo}
                  className="w-full h-44 object-cover bg-muted"
                />
                <div className="p-5 space-y-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-accent/40 px-2.5 py-0.5 text-xs font-bold text-accent-foreground">
                    <Tag className="h-3 w-3" />
                    Vigente hasta el {formatFechaEs(p.fechaFin)}
                  </span>
                  <h2 className="font-bold text-lg">{p.titulo}</h2>
                  <p className="text-sm text-muted-foreground">{p.descripcion}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </PublicShell>
  );
}
