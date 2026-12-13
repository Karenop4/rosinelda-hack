'use client';

import { useEffect, useState, useCallback } from 'react';
import { toast } from 'sonner';
import {
  Plus,
  Search,
  Pencil,
  Upload,
  Trash2,
  Star,
  CheckCircle2,
  XCircle,
  Loader2,
  FolderPlus,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { formatearDinero } from '@/lib/money';
import { SearchableSelect } from '@/components/ui/searchable-select';

interface Categoria {
  id: number;
  nombre: string;
  tipo: 'sabor' | 'cono' | 'copa' | 'topping' | 'bebida' | 'otro';
  orden: number;
  activo: number;
}

interface Insumo {
  id: number;
  nombre: string;
  unidad: 'g' | 'ml' | 'unidad';
  stockActual: number;
}

interface RecetaItem {
  insumoId: number;
  insumoNombre?: string;
  unidad?: string;
  cantidad: number;
}

interface Producto {
  id: number;
  categoriaId: number;
  categoriaNombre: string;
  nombre: string;
  descripcion: string;
  precioCentavos: number;
  imagenUrl: string | null;
  activo: number;
  destacado: number;
  disponible: boolean;
  receta: RecetaItem[];
}

export function CatalogoManager({ isAdmin = true }: Readonly<{ isAdmin?: boolean }>) {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [insumos, setInsumos] = useState<Insumo[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<number | 'all'>('all');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 9;

  // Modal producto
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Producto | null>(null);
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [precioUsd, setPrecioUsd] = useState('1.50');
  const [categoriaId, setCategoriaId] = useState<number>(0);
  const [imagenUrl, setImagenUrl] = useState<string>('/vibe/placeholder-helado.svg');
  const [destacado, setDestacado] = useState(false);
  const [activo, setActivo] = useState(true);
  const [receta, setReceta] = useState<Array<{ insumoId: number; cantidad: number }>>([]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Modal categoría
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [catNombre, setCatNombre] = useState('');
  const [catTipo, setCatTipo] = useState<Categoria['tipo']>('otro');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, cRes, iRes] = await Promise.all([
        fetch('/api/productos', { cache: 'no-store' }),
        fetch('/api/categorias', { cache: 'no-store' }),
        fetch('/api/insumos', { cache: 'no-store' }),
      ]);
      const [pData, cData, iData] = await Promise.all([
        pRes.json(),
        cRes.json(),
        iRes.json(),
      ]);
      setProductos(pData.productos ?? []);
      setCategorias(cData.categorias ?? []);
      setInsumos(iData.insumos ?? []);
    } catch {
      toast.error('No se pudo cargar el catálogo.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(id);
  }, [loadData]);

  function openCreate() {
    setEditing(null);
    setNombre('');
    setDescripcion('');
    setPrecioUsd('1.50');
    setCategoriaId(categorias[0]?.id ?? 0);
    setImagenUrl('/vibe/placeholder-helado.svg');
    setDestacado(false);
    setActivo(true);
    setReceta(insumos[0] ? [{ insumoId: insumos[0].id, cantidad: 100 }] : []);
    setModalOpen(true);
  }

  function openEdit(prod: Producto) {
    setEditing(prod);
    setNombre(prod.nombre);
    setDescripcion(prod.descripcion);
    setPrecioUsd((prod.precioCentavos / 100).toFixed(2));
    setCategoriaId(prod.categoriaId);
    setImagenUrl(prod.imagenUrl || '/vibe/placeholder-helado.svg');
    setDestacado(prod.destacado === 1);
    setActivo(prod.activo === 1);
    setReceta(
      prod.receta.map((r) => ({ insumoId: r.insumoId, cantidad: r.cantidad })),
    );
    setModalOpen(true);
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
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
    } catch {
      toast.error('Error de red al subir la imagen.');
    } finally {
      setUploading(false);
    }
  }

  async function updateExistingProducto(productoId: number, precioCentavos: number): Promise<boolean> {
    const rRes = await fetch(`/api/productos/${productoId}/receta`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: receta }),
    });
    if (!rRes.ok) {
      const err = await rRes.json();
      toast.error(err?.error?.message || 'Error al guardar la receta.');
      return false;
    }

    const pRes = await fetch(`/api/productos/${productoId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nombre,
        descripcion,
        precioCentavos,
        categoriaId,
        imagenUrl,
        destacado: destacado ? 1 : 0,
        activo: activo ? 1 : 0,
      }),
    });
    const pData = await pRes.json();
    if (!pRes.ok) {
      toast.error(pData?.error?.message || 'Error al actualizar el producto.');
      return false;
    }
    toast.success('Producto actualizado correctamente.');
    return true;
  }

  async function createNewProducto(precioCentavos: number): Promise<boolean> {
    const res = await fetch('/api/productos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nombre,
        descripcion,
        precioCentavos,
        categoriaId,
        imagenUrl,
        destacado: destacado ? 1 : 0,
        activo: activo ? 1 : 0,
        receta,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data?.error?.message || 'Error al crear el producto.');
      return false;
    }
    toast.success('Producto creado correctamente.');
    return true;
  }

  async function handleSaveProducto(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    const precioCentavos = Math.round(Number(precioUsd.replace(',', '.')) * 100);
    if (!Number.isFinite(precioCentavos) || precioCentavos <= 0) {
      toast.error('Ingresa un precio válido mayor a 0.');
      return;
    }
    if (activo && receta.length === 0) {
      toast.error('Un producto activo debe tener al menos un insumo en su receta.');
      return;
    }

    setSaving(true);
    try {
      const ok = editing
        ? await updateExistingProducto(editing.id, precioCentavos)
        : await createNewProducto(precioCentavos);
      if (!ok) return;
      setModalOpen(false);
      await loadData();
    } catch {
      toast.error('Error de conexión al guardar.');
    } finally {
      setSaving(false);
    }
  }

  async function toggleActivo(prod: Producto) {
    const nuevo = prod.activo === 1 ? 0 : 1;
    const res = await fetch(`/api/productos/${prod.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ activo: nuevo }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data?.error?.message || 'No se pudo cambiar el estado.');
      return;
    }
    toast.success(nuevo === 1 ? 'Producto activado.' : 'Producto desactivado.');
    void loadData();
  }

  async function handleCreateCategoria(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    const res = await fetch('/api/categorias', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nombre: catNombre, tipo: catTipo, orden: categorias.length + 1 }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data?.error?.message || 'No se pudo crear la categoría.');
      return;
    }
    toast.success('Categoría creada.');
    setCatNombre('');
    setCatModalOpen(false);
    void loadData();
  }

  const filtered = productos.filter((p) => {
    const matchCat = catFilter === 'all' || p.categoriaId === catFilter;
    const matchSearch =
      p.nombre.toLowerCase().includes(search.toLowerCase()) ||
      p.categoriaNombre.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Catálogo de Productos</h1>
          <p className="text-sm text-muted-foreground">
            {isAdmin
              ? 'Administra sabores, copas, conos, toppings, bebidas, precios y recetas.'
              : 'Consulta el catálogo de productos, precios y disponibilidad (solo lectura).'}
          </p>
        </div>
        {isAdmin && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCatModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-medium hover:bg-muted transition cursor-pointer"
            >
              <FolderPlus className="h-4 w-4" />
              Nueva categoría
            </button>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm hover:opacity-90 transition cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Nuevo producto
            </button>
          </div>
        )}
      </div>

      {/* Filtros */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar producto o categoría..."
            className="w-full rounded-xl border border-input bg-card pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setCatFilter('all')}
            className={`rounded-xl px-3 py-2 text-xs font-medium transition cursor-pointer ${
              catFilter === 'all'
                ? 'bg-primary text-primary-foreground'
                : 'bg-card border border-border hover:bg-muted'
            }`}
          >
            Todas
          </button>
          {categorias.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCatFilter(c.id)}
              className={`rounded-xl px-3 py-2 text-xs font-medium transition cursor-pointer ${
                catFilter === c.id
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-card border border-border hover:bg-muted'
              }`}
            >
              {c.nombre}
            </button>
          ))}
        </div>
      </div>

      {/* Lista */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-40 rounded-2xl bg-muted animate-pulse" />
          ))}
        </div>
      )}
      {!loading && filtered.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border p-12 text-center text-muted-foreground">
          No hay productos que coincidan con el filtro.
        </div>
      )}
      {!loading && filtered.length > 0 && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {paginated.map((prod) => (
            <div
              key={prod.id}
              className={`rounded-2xl border bg-card p-4 flex flex-col justify-between gap-3 ${
                prod.activo === 1 ? 'border-border' : 'border-border opacity-60'
              }`}
            >
              <div className="flex gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={prod.imagenUrl || '/vibe/placeholder-helado.svg'}
                  alt={prod.nombre}
                  className="h-20 w-20 rounded-xl object-cover bg-muted shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-sm truncate">{prod.nombre}</h3>
                    {prod.destacado === 1 && (
                      <Star className="h-4 w-4 text-accent-foreground fill-accent shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">{prod.categoriaNombre}</p>
                  <p className="text-base font-bold text-primary mt-1">
                    {formatearDinero(prod.precioCentavos)}{' '}
                    <span className="text-[11px] font-normal text-muted-foreground">
                      sin IVA
                    </span>
                  </p>
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        prod.disponible
                          ? 'bg-secondary/30 text-secondary-foreground'
                          : 'bg-destructive/15 text-destructive'
                      }`}
                    >
                      {prod.disponible ? 'Disponible' : 'Sin stock / Inactivo'}
                    </span>
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                      {prod.receta.length} insumo(s)
                    </span>
                  </div>
                </div>
              </div>

              {isAdmin && (
                <div className="flex items-center justify-end gap-2 border-t border-border pt-3">
                  <button
                    type="button"
                    onClick={() => toggleActivo(prod)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium hover:bg-muted transition cursor-pointer"
                  >
                    {prod.activo === 1 ? (
                      <>
                        <XCircle className="h-3.5 w-3.5 text-muted-foreground" />
                        Desactivar
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                        Activar
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(prod)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-muted px-3 py-1.5 text-xs font-semibold hover:bg-primary hover:text-primary-foreground transition cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Editar
                  </button>
                </div>
              )}
            </div>
          ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between text-xs text-muted-foreground pt-2">
              <span>
                Página <strong className="text-foreground">{currentPage}</strong> de{' '}
                <strong className="text-foreground">{totalPages}</strong> ({filtered.length}{' '}
                productos)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-xl border border-border bg-card px-3 py-2 font-medium text-foreground hover:bg-muted disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Anterior
                </button>
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 rounded-xl border border-border bg-card px-3 py-2 font-medium text-foreground hover:bg-muted disabled:opacity-40 cursor-pointer"
                >
                  Siguiente
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal Producto + Receta */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-2xl bg-card border border-border p-6 shadow-xl my-8 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold mb-4">
              {editing ? `Editar: ${editing.nombre}` : 'Nuevo Producto'}
            </h2>
            <form onSubmit={handleSaveProducto} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="prod-nombre" className="text-xs font-medium block mb-1">
                    Nombre *
                  </label>
                  <input
                    id="prod-nombre"
                    required
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="prod-cat" className="text-xs font-medium block mb-1">
                    Categoría *
                  </label>
                  <select
                    id="prod-cat"
                    required
                    value={categoriaId}
                    onChange={(e) => setCategoriaId(Number(e.target.value))}
                    className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                  >
                    {categorias.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nombre}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="prod-desc" className="text-xs font-medium block mb-1">
                  Descripción
                </label>
                <textarea
                  id="prod-desc"
                  rows={2}
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                <div>
                  <label htmlFor="prod-precio" className="text-xs font-medium block mb-1">
                    Precio sin IVA (USD) *
                  </label>
                  <input
                    id="prod-precio"
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={precioUsd}
                    onChange={(e) => setPrecioUsd(e.target.value)}
                    className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                  />
                </div>
                <div className="flex items-center gap-4 pb-2">
                  <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={destacado}
                      onChange={(e) => setDestacado(e.target.checked)}
                    />
                    <span>Destacado</span>
                  </label>
                  <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activo}
                      onChange={(e) => setActivo(e.target.checked)}
                    />
                    <span>Activo</span>
                  </label>
                </div>
              </div>

              {/* Imagen Vercel Blob */}
              <div className="rounded-xl border border-border p-3 flex items-center gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imagenUrl || '/vibe/placeholder-helado.svg'}
                  alt="Preview"
                  className="h-16 w-16 rounded-xl object-cover bg-muted"
                />
                <div className="flex-1 space-y-1">
                  <p className="text-xs font-medium">Imagen del producto (máx. 4 MB)</p>
                  <label className="inline-flex items-center gap-2 rounded-lg border border-border bg-muted px-3 py-1.5 text-xs font-medium hover:bg-background cursor-pointer">
                    {uploading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    {uploading ? 'Subiendo a Blob...' : 'Subir imagen'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleFileUpload}
                      disabled={uploading}
                    />
                  </label>
                </div>
              </div>

              {/* Editor de Receta */}
              <div className="rounded-xl border border-border p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold">Receta (insumos que descuenta)</h3>
                    <p className="text-xs text-muted-foreground">
                      Obligatoria para productos activos.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (!insumos[0]) return;
                      setReceta((prev) => [
                        ...prev,
                        { insumoId: insumos[0].id, cantidad: 50 },
                      ]);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-secondary px-2.5 py-1.5 text-xs font-semibold text-secondary-foreground cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Agregar insumo
                  </button>
                </div>

                {receta.length === 0 ? (
                  <p className="text-xs text-destructive">
                    Agrega al menos un insumo a la receta.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {receta.map((item, idx) => {
                      const insObj = insumos.find((i) => i.id === item.insumoId);
                      return (
                        <div key={`${item.insumoId}-${idx}`} className="flex items-center gap-2">
                          <SearchableSelect
                            ariaLabel="Seleccionar insumo"
                            className="flex-1"
                            value={String(item.insumoId)}
                            onChange={(val) => {
                              const num = Number(val);
                              setReceta((prev) =>
                                prev.map((r, i) => (i === idx ? { ...r, insumoId: num } : r)),
                              );
                            }}
                            searchPlaceholder="Buscar insumo..."
                            options={insumos.map((ins) => ({
                              value: String(ins.id),
                              label: ins.nombre,
                              sublabel: ins.unidad,
                            }))}
                          />
                          <input
                            type="number"
                            min={1}
                            required
                            value={item.cantidad}
                            onChange={(e) => {
                              const val = Math.max(1, Number(e.target.value));
                              setReceta((prev) =>
                                prev.map((r, i) => (i === idx ? { ...r, cantidad: val } : r)),
                              );
                            }}
                            className="w-24 rounded-lg border border-input bg-background px-2.5 py-1.5 text-sm"
                          />
                          <span className="text-xs text-muted-foreground w-12">
                            {insObj?.unidad ?? ''}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setReceta((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="p-1.5 text-destructive hover:bg-destructive/10 rounded-lg cursor-pointer"
                            aria-label="Quitar insumo"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-border px-4 py-2 text-sm font-medium hover:bg-muted cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Guardando...' : 'Guardar producto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Categoría */}
      {catModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-card border border-border p-6 shadow-xl">
            <h2 className="text-lg font-bold mb-4">Nueva Categoría</h2>
            <form onSubmit={handleCreateCategoria} className="space-y-4">
              <div>
                <label htmlFor="cat-nombre" className="text-xs font-medium block mb-1">
                  Nombre *
                </label>
                <input
                  id="cat-nombre"
                  required
                  value={catNombre}
                  onChange={(e) => setCatNombre(e.target.value)}
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="cat-tipo" className="text-xs font-medium block mb-1">
                  Tipo *
                </label>
                <select
                  id="cat-tipo"
                  value={catTipo}
                  onChange={(e) => setCatTipo(e.target.value as Categoria['tipo'])}
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="sabor">Sabor</option>
                  <option value="cono">Cono</option>
                  <option value="copa">Copa</option>
                  <option value="topping">Topping</option>
                  <option value="bebida">Bebida</option>
                  <option value="otro">Otro</option>
                </select>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCatModalOpen(false)}
                  className="rounded-xl border border-border px-4 py-2 text-sm cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground cursor-pointer"
                >
                  Crear
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
