'use client';

import { useEffect, useState } from 'react';
import { upload } from '@vercel/blob/client';
import { toast } from 'sonner';
import {
  Save,
  Upload,
  Loader2,
  ExternalLink,
  Film,
  Trash2,
  Sparkles,
  Store,
  MapPin,
  Globe,
} from 'lucide-react';
import { SearchableSelect } from '@/components/ui/searchable-select';

interface ProductoOption {
  id: number;
  nombre: string;
  categoriaNombre: string;
  activo: number;
}

type ConfigTab = 'negocio' | 'contacto' | 'publico';

export function ConfiguracionForm() {
  const [tab, setTab] = useState<ConfigTab>('negocio');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingHero, setUploadingHero] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);

  const [productos, setProductos] = useState<ProductoOption[]>([]);
  const [productoDelDiaId, setProductoDelDiaId] = useState<string>('');

  // Tab 1: Negocio e IVA
  const [ivaPct, setIvaPct] = useState('15');
  const [nombreLocal, setNombreLocal] = useState('La Rosinelda');
  const [rucLocal, setRucLocal] = useState('1099999999001');
  const [horario, setHorario] = useState('');
  const [historia, setHistoria] = useState('');

  // Tab 2: Contacto, Ubicación y Redes
  const [direccion, setDireccion] = useState('');
  const [mapaUrl, setMapaUrl] = useState('');
  const [telefono, setTelefono] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [instagram, setInstagram] = useState('https://www.instagram.com/rosinelda_ec');
  const [facebook, setFacebook] = useState(
    'https://www.facebook.com/rosineldaec/?locale=es_LA',
  );

  // Tab 3: Sitio Público y Club Rosinelda
  const [heroImageUrl, setHeroImageUrl] = useState('');
  const [heroVideoUrl, setHeroVideoUrl] = useState('');
  const [fidelidadActiva, setFidelidadActiva] = useState(true);
  const [fidelidadMeta, setFidelidadMeta] = useState('10');
  const [fidelidadPremioUsd, setFidelidadPremioUsd] = useState('1.50');

  useEffect(() => {
    Promise.all([
      fetch('/api/configuracion', { cache: 'no-store' }).then((r) => r.json()),
      fetch('/api/productos', { cache: 'no-store' }).then((r) => r.json()),
    ])
      .then(([cfgData, prodData]) => {
        const c = cfgData.configuracion ?? {};
        if (c.iva_bp) setIvaPct(String(Number(c.iva_bp) / 100));
        if (c.nombre_local) setNombreLocal(c.nombre_local);
        if (c.ruc_local) setRucLocal(c.ruc_local);
        if (c.direccion) setDireccion(c.direccion);
        if (c.mapa_url) setMapaUrl(c.mapa_url);
        if (c.telefono) setTelefono(c.telefono);
        if (c.whatsapp) setWhatsapp(c.whatsapp);
        if (c.horario) setHorario(c.horario);
        if (c.historia) setHistoria(c.historia);
        if (c.hero_image_url) setHeroImageUrl(c.hero_image_url);
        if (c.hero_video_url) setHeroVideoUrl(c.hero_video_url);
        if (c.producto_del_dia_id) setProductoDelDiaId(c.producto_del_dia_id);
        if (c.fidelidad_activa !== undefined) {
          setFidelidadActiva(c.fidelidad_activa === '1');
        }
        if (c.fidelidad_meta) setFidelidadMeta(c.fidelidad_meta);
        if (c.fidelidad_premio_centavos) {
          setFidelidadPremioUsd((Number(c.fidelidad_premio_centavos) / 100).toFixed(2));
        }
        if (c.redes) {
          try {
            const parsed = JSON.parse(c.redes) as {
              instagram?: string;
              facebook?: string;
            };
            if (parsed.instagram) setInstagram(parsed.instagram);
            if (parsed.facebook) setFacebook(parsed.facebook);
          } catch {
            // ignorar JSON inválido
          }
        }

        const activeProds = (prodData.productos ?? []).filter(
          (p: ProductoOption) => p.activo === 1,
        );
        setProductos(activeProds);
      })
      .catch(() => toast.error('No se pudo cargar la configuración.'))
      .finally(() => setLoading(false));
  }, []);

  async function handleUploadHero(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingHero(true);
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
      toast.success('Portada lista. Haz clic en Guardar cambios.');
    } finally {
      setUploadingHero(false);
    }
  }

  async function handleUploadVideo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 30 * 1024 * 1024) {
      toast.error('El video supera el límite de 30 MB.');
      return;
    }
    setUploadingVideo(true);
    try {
      const blob = await upload(`rosinelda/videos/${file.name}`, file, {
        access: 'public',
        handleUploadUrl: '/api/uploads/client',
      });
      setHeroVideoUrl(`/api/media?url=${encodeURIComponent(blob.url)}`);
      toast.success('Video subido. Haz clic en Guardar cambios.');
    } catch {
      toast.error('No se pudo subir el video. Intenta con un archivo MP4 menor a 30 MB.');
    } finally {
      setUploadingVideo(false);
    }
  }

  async function handleSubmit(e: React.SyntheticEvent<HTMLFormElement>) {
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
          mapa_url: mapaUrl.trim(),
          telefono,
          whatsapp: whatsapp.replace(/\D/g, ''),
          redes: JSON.stringify({
            instagram: instagram.trim(),
            facebook: facebook.trim(),
          }),
          horario,
          historia,
          producto_del_dia_id: productoDelDiaId,
          hero_image_url: heroImageUrl,
          hero_video_url: heroVideoUrl,
          fidelidad_activa: fidelidadActiva ? '1' : '0',
          fidelidad_meta: String(Math.max(2, Math.trunc(Number(fidelidadMeta) || 10))),
          fidelidad_premio_centavos: String(
            Math.max(
              25,
              Math.round((Number(fidelidadPremioUsd.replace(',', '.')) || 1.5) * 100),
            ),
          ),
        }),
      });
      if (!res.ok) {
        toast.error('No se pudo guardar la configuración.');
        return;
      }
      toast.success('Configuración guardada correctamente.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="h-80 rounded-2xl bg-muted animate-pulse max-w-3xl" />;
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Configuración del Local</h1>
        <p className="text-sm text-muted-foreground">
          Organizada por secciones para administrar impuestos, contacto, redes sociales y sitio público.
        </p>
      </div>

      {/* Pestañas */}
      <div className="flex flex-wrap gap-2 border-b border-border pb-2">
        {(
          [
            { id: 'negocio', label: 'Negocio e IVA', icon: Store },
            { id: 'contacto', label: 'Ubicación y Redes', icon: MapPin },
            { id: 'publico', label: 'Sitio Público y Club', icon: Globe },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition cursor-pointer ${
                tab === item.id
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'bg-card border border-border text-foreground hover:bg-muted'
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-border bg-card p-6 space-y-5"
      >
        {tab === 'negocio' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cfg-iva" className="text-xs font-medium block mb-1">
                  Tarifa de IVA (%) *
                </label>
                <input
                  id="cfg-iva"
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
                <label htmlFor="cfg-ruc" className="text-xs font-medium block mb-1">
                  RUC del local
                </label>
                <input
                  id="cfg-ruc"
                  required
                  value={rucLocal}
                  onChange={(e) => setRucLocal(e.target.value)}
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cfg-nombre" className="text-xs font-medium block mb-1">
                  Nombre del local
                </label>
                <input
                  id="cfg-nombre"
                  required
                  value={nombreLocal}
                  onChange={(e) => setNombreLocal(e.target.value)}
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="cfg-horario" className="text-xs font-medium block mb-1">
                  Horario de atención
                </label>
                <input
                  id="cfg-horario"
                  value={horario}
                  onChange={(e) => setHorario(e.target.value)}
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="cfg-historia" className="text-xs font-medium block mb-1">
                Historia del local (sitio público)
              </label>
              <textarea
                id="cfg-historia"
                rows={4}
                value={historia}
                onChange={(e) => setHistoria(e.target.value)}
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
          </div>
        )}

        {tab === 'contacto' && (
          <div className="space-y-4">
            <div>
              <label htmlFor="cfg-direccion" className="text-xs font-medium block mb-1">
                Dirección física
              </label>
              <input
                id="cfg-direccion"
                value={direccion}
                onChange={(e) => setDireccion(e.target.value)}
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="cfg-mapa" className="text-xs font-medium block mb-1">
                Enlace de ubicación en Google Maps (opcional)
              </label>
              <input
                id="cfg-mapa"
                type="url"
                value={mapaUrl}
                onChange={(e) => setMapaUrl(e.target.value)}
                placeholder="https://maps.google.com/..."
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cfg-telefono" className="text-xs font-medium block mb-1">
                  Teléfono
                </label>
                <input
                  id="cfg-telefono"
                  value={telefono}
                  onChange={(e) => setTelefono(e.target.value)}
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="cfg-whatsapp" className="text-xs font-medium block mb-1">
                  WhatsApp (ej. 593991234567)
                </label>
                <div className="flex gap-2">
                  <input
                    id="cfg-whatsapp"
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
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Probar
                    </a>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border">
              <div>
                <label htmlFor="cfg-instagram" className="text-xs font-medium block mb-1">
                  Instagram (URL)
                </label>
                <input
                  id="cfg-instagram"
                  type="url"
                  value={instagram}
                  onChange={(e) => setInstagram(e.target.value)}
                  placeholder="https://www.instagram.com/rosinelda_ec"
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="cfg-facebook" className="text-xs font-medium block mb-1">
                  Facebook (URL)
                </label>
                <input
                  id="cfg-facebook"
                  type="url"
                  value={facebook}
                  onChange={(e) => setFacebook(e.target.value)}
                  placeholder="https://www.facebook.com/rosineldaec/"
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>
        )}

        {tab === 'publico' && (
          <div className="space-y-5">
            {/* Producto del día */}
            <div className="rounded-xl bg-accent/25 border border-border p-4 space-y-2">
              <p className="text-xs font-bold flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-primary" />
                Producto del día (se destaca en la portada del sitio público)
              </p>
              <SearchableSelect
                ariaLabel="Producto del día"
                value={productoDelDiaId}
                onChange={setProductoDelDiaId}
                placeholder="Automático (sabor más vendido de la semana)"
                searchPlaceholder="Buscar producto..."
                options={[
                  { value: '', label: 'Automático (sabor más vendido de la semana)' },
                  ...productos.map((p) => ({
                    value: String(p.id),
                    label: p.nombre,
                    sublabel: p.categoriaNombre,
                  })),
                ]}
              />
            </div>

            {/* Club Rosinelda */}
            <div className="rounded-xl border border-border bg-secondary/15 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold">
                  Programa de Recompensas · Club Rosinelda
                </p>
                <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={fidelidadActiva}
                    onChange={(e) => setFidelidadActiva(e.target.checked)}
                  />
                  Activo
                </label>
              </div>
              {fidelidadActiva && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="cfg-meta" className="text-xs font-medium block mb-1">
                      Compras para ganar premio
                    </label>
                    <input
                      id="cfg-meta"
                      type="number"
                      min={2}
                      max={50}
                      value={fidelidadMeta}
                      onChange={(e) => setFidelidadMeta(e.target.value)}
                      className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label htmlFor="cfg-premio" className="text-xs font-medium block mb-1">
                      Descuento de premio (USD)
                    </label>
                    <input
                      id="cfg-premio"
                      type="number"
                      step="0.25"
                      min="0.25"
                      value={fidelidadPremioUsd}
                      onChange={(e) => setFidelidadPremioUsd(e.target.value)}
                      className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm font-mono"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Portada Hero */}
            <div className="rounded-xl border border-border p-3.5 flex items-center gap-4">
              {heroImageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={heroImageUrl}
                  alt="Portada"
                  className="h-16 w-24 rounded-xl object-cover bg-muted shrink-0"
                />
              ) : (
                <div className="h-16 w-24 rounded-xl bg-muted flex items-center justify-center text-[11px] text-muted-foreground shrink-0">
                  Sin foto
                </div>
              )}
              <div className="flex-1 space-y-1">
                <p className="text-xs font-semibold">Foto de portada del sitio público</p>
                <label className="inline-flex items-center gap-2 rounded-lg border border-border bg-muted px-3 py-1.5 text-xs font-medium hover:bg-background cursor-pointer">
                  {uploadingHero ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  {uploadingHero ? 'Subiendo...' : 'Elegir foto'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleUploadHero}
                    disabled={uploadingHero}
                  />
                </label>
              </div>
            </div>

            {/* Video promocional */}
            <div className="rounded-xl border border-border p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold flex items-center gap-1.5">
                  <Film className="h-4 w-4 text-primary" />
                  Video promocional de portada (MP4, máx. 30 MB)
                </p>
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted px-3 py-1.5 text-xs font-medium hover:bg-background cursor-pointer">
                    {uploadingVideo ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    {uploadingVideo ? 'Subiendo video...' : 'Subir video'}
                    <input
                      type="file"
                      accept="video/mp4,video/webm"
                      className="hidden"
                      onChange={handleUploadVideo}
                      disabled={uploadingVideo}
                    />
                  </label>
                  {heroVideoUrl && (
                    <button
                      type="button"
                      onClick={() => setHeroVideoUrl('')}
                      className="p-1.5 rounded-lg text-destructive hover:bg-destructive/10 cursor-pointer"
                      title="Quitar video"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
              {heroVideoUrl && (
                <video
                  src={heroVideoUrl}
                  controls
                  muted
                  className="w-full max-h-48 rounded-xl bg-black object-cover"
                />
              )}
            </div>
          </div>
        )}

        <div className="flex justify-end pt-3 border-t border-border">
          <button
            type="submit"
            disabled={saving || uploadingHero || uploadingVideo}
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
