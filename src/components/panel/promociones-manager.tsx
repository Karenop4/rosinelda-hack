'use client';

import { useEffect, useState, useCallback } from 'react';
import { toast } from 'sonner';
import { Plus, Tag, Pencil, CheckCircle2, XCircle, Upload, Loader2 } from 'lucide-react';

interface Promocion {
  id: number;
  titulo: string;
  descripcion: string;
  imagenUrl: string | null;
  tipoDescuento: 'porcentaje' | 'monto' | 'ninguno';
  valorDescuento: number;
  fechaInicio: string;
  fechaFin: string;
  activa: number;
}

export function PromocionesManager() {
  const [promos, setPromos] = useState<Promocion[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Promocion | null>(null);
  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [tipoDescuento, setTipoDescuento] = useState<Promocion['tipoDescuento']>('porcentaje');
  const [valorDescuento, setValorDescuento] = useState('15');
  const [fechaInicio, setFechaInicio] = useState(() => new Date().toISOString().slice(0, 10));
  const [fechaFin, setFechaFin] = useState(() =>
    new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
  );
  const [activa, setActiva] = useState(true);
  const [imagenUrl, setImagenUrl] = useState('/vibe/placeholder-helado.svg');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/promociones', { cache: 'no-store' });
      const data = await res.json();
      setPromos(data.promociones ?? []);
    } catch {
      toast.error('No se pudieron cargar las promociones.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(id);
  }, [load]);

  function openCreate() {
    setEditing(null);
    setTitulo('');
    setDescripcion('');
    setTipoDescuento('porcentaje');
    setValorDescuento('15');
    setFechaInicio(new Date().toISOString().slice(0, 10));
    setFechaFin(new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10));
    setActiva(true);
    setImagenUrl('/vibe/placeholder-helado.svg');
    setModalOpen(true);
  }

  function openEdit(p: Promocion) {
    setEditing(p);
    setTitulo(p.titulo);
    setDescripcion(p.descripcion);
    setImagenUrl(p.imagenUrl || '/vibe/placeholder-helado.svg');
    setTipoDescuento(p.tipoDescuento);
    setValorDescuento(
      p.tipoDescuento === 'porcentaje'
        ? String(Math.round(p.valorDescuento / 100))
        : p.tipoDescuento === 'monto'
          ? (p.valorDescuento / 100).toFixed(2)
          : '0',
    );
    setFechaInicio(p.fechaInicio);
    setFechaFin(p.fechaFin);
    setActiva(p.activa === 1);
    setModalOpen(true);
  }

  async function handleUploadImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/uploads', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data?.error?.message || 'Error al subir la imagen.');
        return;
      }
      setImagenUrl(data.url);
      toast.success('Imagen subida a Vercel Blob.');
    } finally {
      setUploading(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const rawVal = Number(valorDescuento.replace(',', '.')) || 0;
      const valorInt =
        tipoDescuento === 'porcentaje'
          ? Math.round(rawVal * 100)
          : tipoDescuento === 'monto'
            ? Math.round(rawVal * 100)
            : 0;

      const payload = {
        titulo,
        descripcion,
        imagenUrl,
        tipoDescuento,
        valorDescuento: valorInt,
        fechaInicio,
        fechaFin,
        activa: activa ? 1 : 0,
      };

      const url = editing ? `/api/promociones/${editing.id}` : '/api/promociones';
      const method = editing ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data?.error?.message || 'Error al guardar promoción.');
        return;
      }
      toast.success(editing ? 'Promoción actualizada.' : 'Promoción creada.');
      setModalOpen(false);
      await load();
    } finally {
      setSaving(false);
    }
  }

  async function toggleActiva(p: Promocion) {
    const res = await fetch(`/api/promociones/${p.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ activa: p.activa === 1 ? 0 : 1 }),
    });
    if (res.ok) {
      toast.success('Estado actualizado.');
      load();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Promociones</h1>
          <p className="text-sm text-muted-foreground">
            Las promociones activas dentro de fecha se muestran automáticamente en el sitio público.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm hover:opacity-90 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Nueva promoción
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-36 rounded-2xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {promos.map((p) => (
            <div
              key={p.id}
              className={`rounded-2xl border bg-card p-5 flex flex-col justify-between gap-3 ${
                p.activa === 1 ? 'border-border' : 'border-border opacity-60'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-bold text-base flex items-center gap-2">
                    <Tag className="h-4 w-4 text-primary shrink-0" />
                    {p.titulo}
                  </h3>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      p.activa === 1
                        ? 'bg-secondary/30 text-secondary-foreground'
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {p.activa === 1 ? 'Activa' : 'Inactiva'}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">{p.descripcion}</p>
                <p className="text-xs text-muted-foreground font-mono">
                  Vigencia: {p.fechaInicio} al {p.fechaFin}
                </p>
              </div>
              <div className="flex justify-end gap-2 border-t border-border pt-3">
                <button
                  type="button"
                  onClick={() => toggleActiva(p)}
                  className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:bg-muted cursor-pointer"
                >
                  {p.activa === 1 ? (
                    <>
                      <XCircle className="h-3.5 w-3.5" /> Desactivar
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-primary" /> Activar
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(p)}
                  className="inline-flex items-center gap-1 rounded-lg bg-muted px-3 py-1.5 text-xs font-semibold hover:bg-primary hover:text-primary-foreground transition cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" /> Editar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-card border border-border p-6 shadow-xl">
            <h2 className="text-lg font-bold mb-4">
              {editing ? 'Editar promoción' : 'Nueva promoción'}
            </h2>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="text-xs font-medium block mb-1">Título *</label>
                <input
                  required
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-medium block mb-1">Descripción *</label>
                <textarea
                  required
                  rows={2}
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium block mb-1">Tipo descuento</label>
                  <select
                    value={tipoDescuento}
                    onChange={(e) =>
                      setTipoDescuento(e.target.value as Promocion['tipoDescuento'])
                    }
                    className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                  >
                    <option value="porcentaje">Porcentaje (%)</option>
                    <option value="monto">Monto ($)</option>
                    <option value="ninguno">Informativa</option>
                  </select>
                </div>
                {tipoDescuento !== 'ninguno' && (
                  <div>
                    <label className="text-xs font-medium block mb-1">
                      Valor ({tipoDescuento === 'porcentaje' ? '%' : 'USD'})
                    </label>
                    <input
                      type="number"
                      step={tipoDescuento === 'porcentaje' ? '1' : '0.01'}
                      min="0"
                      value={valorDescuento}
                      onChange={(e) => setValorDescuento(e.target.value)}
                      className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                    />
                  </div>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium block mb-1">Fecha inicio *</label>
                  <input
                    type="date"
                    required
                    value={fechaInicio}
                    onChange={(e) => setFechaInicio(e.target.value)}
                    className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium block mb-1">Fecha fin *</label>
                  <input
                    type="date"
                    required
                    value={fechaFin}
                    onChange={(e) => setFechaFin(e.target.value)}
                    className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                  />
                </div>
              </div>
              {/* Imagen de la promoción */}
              <div className="rounded-xl border border-border p-3 flex items-center gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imagenUrl || '/vibe/placeholder-helado.svg'}
                  alt="Preview promoción"
                  className="h-16 w-16 rounded-xl object-cover bg-muted"
                />
                <div className="flex-1 space-y-1">
                  <p className="text-xs font-medium">Imagen promocional (máx. 4 MB)</p>
                  <label className="inline-flex items-center gap-2 rounded-lg border border-border bg-muted px-3 py-1.5 text-xs font-medium hover:bg-background cursor-pointer">
                    {uploading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    {uploading ? 'Subiendo...' : 'Subir imagen'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleUploadImage}
                      disabled={uploading}
                    />
                  </label>
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={activa}
                  onChange={(e) => setActiva(e.target.checked)}
                />
                Promoción activa
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-border px-4 py-2 text-sm cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground cursor-pointer"
                >
                  {saving ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
