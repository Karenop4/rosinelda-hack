'use client';

import { useEffect, useState, useCallback } from 'react';
import { toast } from 'sonner';
import {
  Plus,
  AlertTriangle,
  ArrowDownCircle,
  SlidersHorizontal,
  History,
  Package,
} from 'lucide-react';
import { SearchableSelect } from '@/components/ui/searchable-select';

interface Insumo {
  id: number;
  nombre: string;
  unidad: 'g' | 'ml' | 'unidad';
  stockActual: number;
  stockMinimo: number;
  activo: number;
  stockBajo: boolean;
  sugerenciaReposicion: number;
}

interface Movimiento {
  id: number;
  insumoId: number;
  insumoNombre: string;
  unidad: string;
  tipo: 'ingreso' | 'salida_venta' | 'devolucion_anulacion' | 'ajuste';
  cantidad: number;
  stockResultante: number;
  usuarioNombre: string;
  nota: string | null;
  createdAt: string;
}

const TIPO_LABEL: Record<Movimiento['tipo'], string> = {
  ingreso: 'Ingreso',
  salida_venta: 'Salida por venta',
  devolucion_anulacion: 'Devolución anulación',
  ajuste: 'Ajuste',
};

export function InventarioManager({ isAdmin }: { isAdmin: boolean }) {
  const [tab, setTab] = useState<'insumos' | 'movimientos'>('insumos');
  const [insumos, setInsumos] = useState<Insumo[]>([]);
  const [movimientos, setMovimientos] = useState<Movimiento[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterInsumoId, setFilterInsumoId] = useState<string>('');
  const [filterTipo, setFilterTipo] = useState<string>('');

  // Modal nuevo insumo
  const [newModal, setNewModal] = useState(false);
  const [nombre, setNombre] = useState('');
  const [unidad, setUnidad] = useState<'g' | 'ml' | 'unidad'>('g');
  const [stockActual, setStockActual] = useState('0');
  const [stockMinimo, setStockMinimo] = useState('100');

  // Modal ingreso / ajuste
  const [actionModal, setActionModal] = useState<{
    type: 'ingreso' | 'ajuste';
    insumo: Insumo;
  } | null>(null);
  const [cantidad, setCantidad] = useState('');
  const [nota, setNota] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadInsumos = useCallback(async () => {
    const res = await fetch('/api/insumos', { cache: 'no-store' });
    const data = await res.json();
    setInsumos(data.insumos ?? []);
  }, []);

  const loadMovimientos = useCallback(async () => {
    const params = new URLSearchParams();
    if (filterInsumoId) params.set('insumoId', filterInsumoId);
    if (filterTipo) params.set('tipo', filterTipo);
    const res = await fetch(`/api/movimientos?${params.toString()}`, {
      cache: 'no-store',
    });
    const data = await res.json();
    setMovimientos(data.movimientos ?? []);
  }, [filterInsumoId, filterTipo]);

  useEffect(() => {
    const id = setTimeout(() => {
      setLoading(true);
      Promise.all([loadInsumos(), loadMovimientos()])
        .catch(() => toast.error('Error al cargar el inventario.'))
        .finally(() => setLoading(false));
    }, 0);
    return () => clearTimeout(id);
  }, [loadInsumos, loadMovimientos]);

  async function handleCreateInsumo(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/insumos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre,
          unidad,
          stockActual: Number(stockActual),
          stockMinimo: Number(stockMinimo),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data?.error?.message || 'No se pudo crear el insumo.');
        return;
      }
      toast.success('Insumo creado.');
      setNewModal(false);
      setNombre('');
      setStockActual('0');
      await Promise.all([loadInsumos(), loadMovimientos()]);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStockAction(e: React.FormEvent) {
    e.preventDefault();
    if (!actionModal) return;
    setSubmitting(true);
    try {
      const endpoint =
        actionModal.type === 'ingreso'
          ? `/api/insumos/${actionModal.insumo.id}/ingreso`
          : `/api/insumos/${actionModal.insumo.id}/ajuste`;

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cantidad: Number(cantidad),
          nota,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data?.error?.message || 'No se pudo registrar el movimiento.');
        return;
      }
      toast.success(
        actionModal.type === 'ingreso'
          ? 'Ingreso registrado correctamente.'
          : 'Ajuste aplicado correctamente.',
      );
      setActionModal(null);
      setCantidad('');
      setNota('');
      await Promise.all([loadInsumos(), loadMovimientos()]);
    } finally {
      setSubmitting(false);
    }
  }

  const lowStockList = insumos.filter((i) => i.stockBajo);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Inventario de Insumos</h1>
          <p className="text-sm text-muted-foreground">
            {isAdmin
              ? 'Controla stock, registra ingresos de mercadería, ajustes y revisa el historial.'
              : 'Consulta el stock disponible de insumos (solo lectura).'}
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={() => setNewModal(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm hover:opacity-90 transition cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Nuevo insumo
          </button>
        )}
      </div>

      {/* Alerta de stock bajo */}
      {lowStockList.length > 0 && (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-semibold text-destructive">
              {lowStockList.length} insumo(s) con stock bajo
            </p>
            <p className="text-muted-foreground text-xs mt-0.5">
              {lowStockList
                .map(
                  (i) =>
                    `${i.nombre} (${i.stockActual}/${i.stockMinimo} ${i.unidad} · sugerido: +${i.sugerenciaReposicion} ${i.unidad})`,
                )
                .join(' · ')}
            </p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 border-b border-border pb-2">
        <button
          type="button"
          onClick={() => setTab('insumos')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition cursor-pointer ${
            tab === 'insumos'
              ? 'bg-primary text-primary-foreground'
              : 'hover:bg-muted text-foreground'
          }`}
        >
          <Package className="h-4 w-4" />
          Insumos ({insumos.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('movimientos')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition cursor-pointer ${
            tab === 'movimientos'
              ? 'bg-primary text-primary-foreground'
              : 'hover:bg-muted text-foreground'
          }`}
        >
          <History className="h-4 w-4" />
          Historial de movimientos
        </button>
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-14 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : tab === 'insumos' ? (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full text-sm text-left">
            <thead className="bg-muted/60 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Insumo</th>
                <th className="px-4 py-3">Stock actual</th>
                <th className="px-4 py-3">Stock mínimo</th>
                <th className="px-4 py-3">Estado</th>
                {isAdmin && <th className="px-4 py-3 text-right">Acciones</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {insumos.map((ins) => (
                <tr key={ins.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3 font-medium">{ins.nombre}</td>
                  <td className="px-4 py-3 font-mono">
                    {ins.stockActual} {ins.unidad}
                  </td>
                  <td className="px-4 py-3 font-mono text-muted-foreground">
                    {ins.stockMinimo} {ins.unidad}
                  </td>
                  <td className="px-4 py-3">
                    {ins.stockBajo ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-destructive/15 px-2.5 py-0.5 text-xs font-semibold text-destructive">
                        Stock bajo · Reponer +{ins.sugerenciaReposicion} {ins.unidad}
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-secondary/30 px-2.5 py-0.5 text-xs font-medium text-secondary-foreground">
                        Óptimo
                      </span>
                    )}
                  </td>
                  {isAdmin && (
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setActionModal({ type: 'ingreso', insumo: ins });
                            setCantidad(
                              ins.sugerenciaReposicion > 0
                                ? String(ins.sugerenciaReposicion)
                                : '500',
                            );
                            setNota('');
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-primary/10 px-2.5 py-1.5 text-xs font-semibold text-primary hover:bg-primary hover:text-primary-foreground transition cursor-pointer"
                        >
                          <ArrowDownCircle className="h-3.5 w-3.5" />
                          Ingreso
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActionModal({ type: 'ajuste', insumo: ins });
                            setCantidad('');
                            setNota('');
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium hover:bg-muted transition cursor-pointer"
                        >
                          <SlidersHorizontal className="h-3.5 w-3.5" />
                          Ajuste
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <SearchableSelect
              ariaLabel="Filtrar por insumo"
              className="w-60"
              value={filterInsumoId}
              onChange={setFilterInsumoId}
              placeholder="Todos los insumos"
              searchPlaceholder="Buscar insumo..."
              options={[
                { value: '', label: 'Todos los insumos' },
                ...insumos.map((i) => ({
                  value: String(i.id),
                  label: i.nombre,
                  sublabel: i.unidad,
                })),
              ]}
            />
            <select
              value={filterTipo}
              onChange={(e) => setFilterTipo(e.target.value)}
              className="rounded-xl border border-input bg-card px-3 py-2 text-sm"
            >
              <option value="">Todos los tipos</option>
              <option value="ingreso">Ingreso</option>
              <option value="salida_venta">Salida por venta</option>
              <option value="devolucion_anulacion">Devolución anulación</option>
              <option value="ajuste">Ajuste</option>
            </select>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-border bg-card">
            <table className="w-full text-sm text-left">
              <thead className="bg-muted/60 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-4 py-3">Insumo</th>
                  <th className="px-4 py-3">Tipo</th>
                  <th className="px-4 py-3">Cantidad</th>
                  <th className="px-4 py-3">Stock final</th>
                  <th className="px-4 py-3">Usuario / Nota</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {movimientos.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-10 text-center text-muted-foreground"
                    >
                      Aún no hay movimientos registrados.
                    </td>
                  </tr>
                ) : (
                  movimientos.map((m) => (
                    <tr key={m.id}>
                      <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                        {new Date(m.createdAt).toLocaleString('es-EC')}
                      </td>
                      <td className="px-4 py-3 font-medium">{m.insumoNombre}</td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">
                          {TIPO_LABEL[m.tipo]}
                        </span>
                      </td>
                      <td
                        className={`px-4 py-3 font-mono font-semibold ${
                          m.cantidad > 0 ? 'text-emerald-700' : 'text-destructive'
                        }`}
                      >
                        {m.cantidad > 0 ? `+${m.cantidad}` : m.cantidad} {m.unidad}
                      </td>
                      <td className="px-4 py-3 font-mono">
                        {m.stockResultante} {m.unidad}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        <span className="font-medium text-foreground">
                          {m.usuarioNombre}
                        </span>
                        {m.nota ? ` · ${m.nota}` : ''}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Nuevo Insumo */}
      {newModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-card border border-border p-6 shadow-xl">
            <h2 className="text-lg font-bold mb-4">Nuevo Insumo</h2>
            <form onSubmit={handleCreateInsumo} className="space-y-4">
              <div>
                <label className="text-xs font-medium block mb-1">Nombre *</label>
                <input
                  required
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-medium block mb-1">Unidad *</label>
                  <select
                    value={unidad}
                    onChange={(e) => setUnidad(e.target.value as 'g' | 'ml' | 'unidad')}
                    className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                  >
                    <option value="g">g</option>
                    <option value="ml">ml</option>
                    <option value="unidad">unidad</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium block mb-1">Stock inicial</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={stockActual}
                    onChange={(e) => setStockActual(e.target.value)}
                    className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium block mb-1">Stock mínimo</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={stockMinimo}
                    onChange={(e) => setStockMinimo(e.target.value)}
                    className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setNewModal(false)}
                  className="rounded-xl border border-border px-4 py-2 text-sm cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground cursor-pointer"
                >
                  {submitting ? 'Creando...' : 'Crear insumo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Ingreso / Ajuste */}
      {actionModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-card border border-border p-6 shadow-xl">
            <h2 className="text-lg font-bold mb-1">
              {actionModal.type === 'ingreso' ? 'Registrar ingreso' : 'Ajustar stock'}
            </h2>
            <p className="text-xs text-muted-foreground mb-4">
              {actionModal.insumo.nombre} · Stock actual:{' '}
              <strong>
                {actionModal.insumo.stockActual} {actionModal.insumo.unidad}
              </strong>
            </p>
            <form onSubmit={handleStockAction} className="space-y-4">
              <div>
                <label className="text-xs font-medium block mb-1">
                  {actionModal.type === 'ingreso'
                    ? `Cantidad a ingresar (${actionModal.insumo.unidad}) *`
                    : `Variación (+ o -, en ${actionModal.insumo.unidad}) *`}
                </label>
                <input
                  type="number"
                  required
                  min={actionModal.type === 'ingreso' ? 1 : undefined}
                  value={cantidad}
                  onChange={(e) => setCantidad(e.target.value)}
                  placeholder={actionModal.type === 'ingreso' ? '500' : '-50 o +50'}
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-medium block mb-1">
                  {actionModal.type === 'ingreso'
                    ? 'Proveedor / Nota *'
                    : 'Motivo del ajuste (obligatorio) *'}
                </label>
                <input
                  required
                  minLength={actionModal.type === 'ingreso' ? 2 : 5}
                  value={nota}
                  onChange={(e) => setNota(e.target.value)}
                  placeholder={
                    actionModal.type === 'ingreso'
                      ? 'Ej. Frutas del Norte - Factura 123'
                      : 'Ej. Merma por cadena de frío'
                  }
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActionModal(null)}
                  className="rounded-xl border border-border px-4 py-2 text-sm cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground cursor-pointer"
                >
                  {submitting ? 'Guardando...' : 'Confirmar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
