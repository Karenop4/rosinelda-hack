'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Save, Upload, Loader2, ExternalLink } from 'lucide-react';

export function ConfiguracionForm() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [ivaPct, setIvaPct] = useState('15');
  const [nombreLocal, setNombreLocal] = useState('La Rosinelda');
  const [rucLocal, setRucLocal] = useState('1099999999001');
  const [direccion, setDireccion] = useState('');
  const [telefono, setTelefono] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [horario, setHorario] = useState('');
  const [historia, setHistoria] = useState('');
  const [heroImageUrl, setHeroImageUrl] = useState('');
  const [heroVideoUrl, setHeroVideoUrl] = useState('');

  useEffect(() => {
    fetch('/api/configuracion', { cache: 'no-store' })
      .then((r) => r.json())
      .then((data) => {
        const c = data.configuracion ?? {};
        if (c.iva_bp) setIvaPct(String(Number(c.iva_bp) / 100));
        if (c.nombre_local) setNombreLocal(c.nombre_local);
        if (c.ruc_local) setRucLocal(c.ruc_local);
        if (c.direccion) setDireccion(c.direccion);
        if (c.telefono) setTelefono(c.telefono);
        if (c.whatsapp) setWhatsapp(c.whatsapp);
        if (c.horario) setHorario(c.horario);
        if (c.historia) setHistoria(c.historia);
        if (c.hero_image_url) setHeroImageUrl(c.hero_image_url);
        if (c.hero_video_url) setHeroVideoUrl(c.hero_video_url);
      })
      .catch(() => toast.error('No se pudo cargar la configuración.'))
      .finally(() => setLoading(false));
  }, []);

  async function handleUploadHero(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/uploads', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data?.error?.message || 'Error al subir la portada.');
        return;
      }
      setHeroImageUrl(data.url);
      toast.success('Portada subida a Vercel Blob. Haz clic en Guardar cambios.');
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const ivaNum = Number(ivaPct.replace(',', '.'));
    if (!Number.isFinite(ivaNum) || ivaNum < 0 || ivaNum > 50) {
      toast.error('Ingresa un porcentaje de IVA válido (0 a 50).');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/configuracion', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          iva_bp: String(Math.round(ivaNum * 100)),
          nombre_local: nombreLocal,
          ruc_local: rucLocal,
          direccion,
          telefono,
          whatsapp: whatsapp.replace(/\D/g, ''),
          horario,
          historia,
          ...(heroImageUrl ? { hero_image_url: heroImageUrl } : {}),
          hero_video_url: heroVideoUrl,
        }),
      });
      if (!res.ok) {
        toast.error('No se pudo guardar la configuración.');
        return;
      }
      toast.success('Configuración guardada. El nuevo IVA aplicará a ventas nuevas.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="h-80 rounded-2xl bg-muted animate-pulse max-w-2xl" />;
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Configuración del Local</h1>
        <p className="text-sm text-muted-foreground">
          Parámetros fiscales simulados (IVA) y datos públicos de La Rosinelda.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-border bg-card p-6 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium block mb-1">
              Tarifa de IVA (%) *
            </label>
            <input
              type="number"
              step="0.5"
              min="0"
              max="50"
              required
              value={ivaPct}
              onChange={(e) => setIvaPct(e.target.value)}
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm font-mono"
            />
            <p className="text-[11px] text-muted-foreground mt-1">
              Por defecto 15 %. Solo afecta a ventas nuevas.
            </p>
          </div>
          <div>
            <label className="text-xs font-medium block mb-1">RUC ficticio</label>
            <input
              required
              value={rucLocal}
              onChange={(e) => setRucLocal(e.target.value)}
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium block mb-1">Nombre del local</label>
            <input
              required
              value={nombreLocal}
              onChange={(e) => setNombreLocal(e.target.value)}
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium block mb-1">Horario</label>
            <input
              value={horario}
              onChange={(e) => setHorario(e.target.value)}
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-medium block mb-1">Dirección</label>
          <input
            value={direccion}
            onChange={(e) => setDireccion(e.target.value)}
            className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium block mb-1">Teléfono</label>
            <input
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium block mb-1">
              WhatsApp (solo dígitos con código de país, ej. 593991234567)
            </label>
            <div className="flex gap-2">
              <input
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value.replace(/\D/g, ''))}
                placeholder="593991234567"
                className="flex-1 rounded-xl border border-input bg-background px-3 py-2 text-sm font-mono"
              />
              {whatsapp && (
                <a
                  href={`https://wa.me/${whatsapp.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-xl border border-border px-3 py-2 text-xs font-medium hover:bg-muted"
                  title="Probar enlace WhatsApp"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Probar
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Portada Hero */}
        <div className="rounded-xl border border-border p-3 flex items-center gap-4">
          {heroImageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={heroImageUrl}
              alt="Portada"
              className="h-16 w-24 rounded-xl object-cover bg-muted"
            />
          ) : (
            <div className="h-16 w-24 rounded-xl bg-muted flex items-center justify-center text-[11px] text-muted-foreground">
              Sin portada
            </div>
          )}
          <div className="flex-1 space-y-1">
            <p className="text-xs font-medium">Imagen de portada del sitio público</p>
            <label className="inline-flex items-center gap-2 rounded-lg border border-border bg-muted px-3 py-1.5 text-xs font-medium hover:bg-background cursor-pointer">
              {uploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              {uploading ? 'Subiendo...' : 'Subir portada'}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleUploadHero}
                disabled={uploading}
              />
            </label>
          </div>
        </div>

        <div>
          <label className="text-xs font-medium block mb-1">
            Video promocional / Producto del día (URL en Vercel Blob)
          </label>
          <input
            value={heroVideoUrl}
            onChange={(e) => setHeroVideoUrl(e.target.value)}
            placeholder="/api/media?url=..."
            className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs font-mono"
          />
          <p className="text-[11px] text-muted-foreground mt-1">
            Para subir un video .mp4 grande desde tu PC ejecuta:{' '}
            <code>pnpm exec tsx --env-file=.env.local scripts/upload-video.ts &quot;ruta/al/video.mp4&quot;</code>
          </p>
        </div>

        <div>
          <label className="text-xs font-medium block mb-1">
            Historia del local (sitio público)
          </label>
          <textarea
            rows={3}
            value={historia}
            onChange={(e) => setHistoria(e.target.value)}
            className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
          />
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Guardando...' : 'Guardar cambios'}
          </button>
        </div>
      </form>
    </div>
  );
}
