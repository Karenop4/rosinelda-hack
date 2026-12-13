import type { Metadata } from 'next';
import { MapPin, Clock, Phone, MessageCircle, ExternalLink } from 'lucide-react';
import { db } from '@/server/db/client';
import { configuracion } from '@/server/db/schema';
import { PublicShell } from '@/components/public/public-shell';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Contacto · La Rosinelda',
  description:
    'Dirección, horarios, WhatsApp y redes sociales oficiales de La Rosinelda en Ibarra, Imbabura.',
};

export default async function ContactoPage() {
  const cfgRows = await db.select().from(configuracion);
  const cfg = new Map(cfgRows.map((c) => [c.clave, c.valor]));

  const nombre = cfg.get('nombre_local') || 'La Rosinelda';
  const direccion = cfg.get('direccion') || 'Ibarra, Imbabura, Ecuador';
  const horario = cfg.get('horario') || 'Lunes a Domingo · 09:00 a 20:30';
  const telefono = cfg.get('telefono') || '06-295-1988';
  const whatsapp = cfg.get('whatsapp') || '593991234567';
  const mapQuery = encodeURIComponent(`${nombre} ${direccion}`);
  const mapaUrl =
    cfg.get('mapa_url') ||
    `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;
  const waText = encodeURIComponent(`Hola ${nombre}, tengo una consulta 🍦`);
  const redes = {
    instagram: 'https://www.instagram.com/rosinelda_ec',
    facebook: 'https://www.facebook.com/rosineldaec/?locale=es_LA',
  };
  try {
    const parsed = JSON.parse(cfg.get('redes') || '{}');
    if (parsed.instagram) redes.instagram = parsed.instagram;
    if (parsed.facebook) redes.facebook = parsed.facebook;
  } catch {}

  return (
    <PublicShell>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">
            Visítanos en Ibarra
          </h1>
          <p className="text-muted-foreground mt-1">
            Te esperamos con helados artesanales, frutas frescas y café recién pasado.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-border bg-card p-6 space-y-4">
            <div className="flex items-start gap-3">
              <MapPin className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <div>
                <h2 className="font-bold text-sm">Dirección</h2>
                <p className="text-sm text-muted-foreground">{direccion}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Clock className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <div>
                <h2 className="font-bold text-sm">Horario de atención</h2>
                <p className="text-sm text-muted-foreground">{horario}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Phone className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <div>
                <h2 className="font-bold text-sm">Teléfono</h2>
                <p className="text-sm text-muted-foreground">{telefono}</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <h2 className="font-bold text-lg">¿Deseas hacer un pedido?</h2>
              <p className="text-sm text-muted-foreground">
                Escríbenos directamente por WhatsApp o abre nuestra ubicación en Google Maps.
              </p>
            </div>
            <div className="flex flex-col gap-3">
              <a
                href={`https://wa.me/${whatsapp}?text=${waText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground hover:opacity-90 transition"
              >
                <MessageCircle className="h-4 w-4" />
                Escribir por WhatsApp
              </a>
              <a
                href={mapaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-border px-5 py-3 text-sm font-semibold hover:bg-muted transition"
              >
                <ExternalLink className="h-4 w-4" />
                Ver ubicación en mapa
              </a>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <a
                  href={redes.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-muted px-4 py-2.5 text-xs font-semibold hover:bg-border/50 transition"
                >
                  Instagram
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <a
                  href={redes.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-muted px-4 py-2.5 text-xs font-semibold hover:bg-border/50 transition"
                >
                  Facebook
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PublicShell>
  );
}
