'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import {
  DollarSign,
  ShoppingBag,
  AlertTriangle,
  Sparkles,
  RefreshCw,
  ShoppingCart,
  Calculator,
  Printer,
  X,
  Lock,
  Unlock,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { formatearDinero } from '@/lib/money';

interface DashboardData {
  fecha: string;
  periodo: 'dia' | 'mes' | 'anio';
  cajaCerradaHoy: boolean;
  rol: 'admin' | 'cajero';
  ventasDia: { cantidad: number; totalCentavos: number };
  totalPorFormaPago: Array<{
    formaPago: 'efectivo' | 'tarjeta' | 'transferencia';
    cantidad: number;
    totalCentavos: number;
  }>;
  topProductos: Array<{
    productoId: number;
    nombreProducto: string;
    unidades: number;
    totalCentavos: number;
  }>;
  insumosBajoStock: Array<{
    id: number;
    nombre: string;
    unidad: string;
    stockActual: number;
    stockMinimo: number;
    sugerenciaReposicion: number;
  }>;
  ventasPorEmpleado?: Array<{
    usuarioId: number;
    nombre: string;
    rol: string;
    cantidadVentas: number;
    totalCentavos: number;
  }>;
  heladoDelDia: { nombre: string; unidades: number } | null;
}

const METODO_LABELS: Record<'efectivo' | 'tarjeta' | 'transferencia', string> = {
  efectivo: 'Efectivo',
  tarjeta: 'Tarjeta',
  transferencia: 'Transferencia',
};

export function DashboardView({ userName }: Readonly<{ userName: string }>) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [periodo, setPeriodo] = useState<'dia' | 'mes' | 'anio'>('dia');
  const [fecha, setFecha] = useState<string>('');
  const [cierreOpen, setCierreOpen] = useState(false);
  const [efectivoContadoUsd, setEfectivoContadoUsd] = useState('');
  const [cierreLoading, setCierreLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('periodo', periodo);
      if (fecha) params.set('fecha', fecha);
      const res = await fetch(`/api/dashboard?${params.toString()}`, {
        cache: 'no-store',
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error?.message || 'Error al cargar métricas.');
        return;
      }
      setData(json);
    } catch {
      toast.error('No se pudo conectar con el panel.');
    } finally {
      setLoading(false);
    }
  }, [periodo, fecha]);

  async function handleCierreAccion(accion: 'cerrar' | 'reabrir') {
    setCierreLoading(true);
    try {
      const res = await fetch('/api/dashboard/cierre', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accion }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error?.message || 'No se pudo actualizar el estado de la caja.');
        return;
      }
      toast.success(
        accion === 'cerrar'
          ? 'Caja cerrada por hoy. No se permitirán nuevas ventas hasta mañana.'
          : 'Caja reabierta correctamente.',
      );
      if (accion === 'cerrar') setCierreOpen(false);
      await load();
    } finally {
      setCierreLoading(false);
    }
  }

  useEffect(() => {
    const id = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(id);
  }, [load]);

  if (loading || !data) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-64 rounded-xl bg-muted animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-muted animate-pulse" />
          ))}
        </div>
        <div className="h-72 rounded-2xl bg-muted animate-pulse" />
      </div>
    );
  }

  const chartPagos = data.totalPorFormaPago.map((p) => ({
    metodo: METODO_LABELS[p.formaPago],
    usd: Number((p.totalCentavos / 100).toFixed(2)),
    cantidad: p.cantidad,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Panel de Gestión · {userName}
          </h1>
          <p className="text-sm text-muted-foreground">
            {data.rol === 'cajero'
              ? `Tus ventas de hoy (${data.fecha}, hora Ecuador)`
              : `Resumen operativo del día (${data.fecha}, hora Ecuador)`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 no-print">
          <button
            type="button"
            onClick={() => {
              void load();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-medium hover:bg-muted cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Actualizar
          </button>
          <button
            type="button"
            onClick={() => {
              const ef =
                data.totalPorFormaPago.find((p) => p.formaPago === 'efectivo')
                  ?.totalCentavos ?? 0;
              setEfectivoContadoUsd((ef / 100).toFixed(2));
              setCierreOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-xs font-bold text-accent-foreground hover:opacity-90 cursor-pointer"
          >
            <Calculator className="h-3.5 w-3.5" />
            Cierre de Caja
          </button>
          <Link
            href="/panel/pos"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90"
          >
            <ShoppingCart className="h-4 w-4" />
            Ir al POS
          </Link>
        </div>
      </div>

      {/* Filtro por Día / Mes / Año */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-3">
        <div className="inline-flex rounded-xl bg-muted p-1 text-xs font-semibold">
          {(
            [
              { id: 'dia', label: 'Por día' },
              { id: 'mes', label: 'Por mes' },
              { id: 'anio', label: 'Por año' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPeriodo(opt.id)}
              className={`rounded-lg px-3.5 py-1.5 transition cursor-pointer ${
                periodo === opt.id
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <input
            type="date"
            aria-label="Fecha de referencia"
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            className="rounded-xl border border-input bg-background px-3 py-1.5 text-xs"
          />
          {fecha && (
            <button
              type="button"
              onClick={() => setFecha('')}
              className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
            >
              Hoy
            </button>
          )}
        </div>
      </div>

      {/* Aviso de Caja Cerrada */}
      {data.cajaCerradaHoy && (
        <div className="rounded-2xl border border-destructive/40 bg-destructive/10 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm text-destructive font-semibold">
            <Lock className="h-5 w-5 shrink-0" />
            <span>
              La caja de hoy está cerrada. No se permiten nuevas ventas hasta mañana.
            </span>
          </div>
          {data.rol === 'admin' && (
            <button
              type="button"
              disabled={cierreLoading}
              onClick={() => {
                void handleCierreAccion('reabrir');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-card border border-border px-3.5 py-2 text-xs font-bold text-foreground hover:bg-muted cursor-pointer disabled:opacity-50"
            >
              <Unlock className="h-3.5 w-3.5" />
              Reabrir caja
            </button>
          )}
        </div>
      )}

      {/* 4 Tarjetas KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-border bg-card p-5 space-y-2">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
            <span>Ventas del día</span>
            <DollarSign className="h-4 w-4 text-primary" />
          </div>
          <p className="text-2xl font-bold text-primary">
            {formatearDinero(data.ventasDia.totalCentavos)}
          </p>
          <p className="text-xs text-muted-foreground">
            {data.ventasDia.cantidad} venta(s) completada(s)
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 space-y-2">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
            <span>Efectivo / Tarjeta / Transf.</span>
            <ShoppingBag className="h-4 w-4 text-secondary-foreground" />
          </div>
          <div className="space-y-0.5 text-xs">
            {data.totalPorFormaPago.map((fp) => (
              <div key={fp.formaPago} className="flex justify-between">
                <span className="capitalize text-muted-foreground">{fp.formaPago}</span>
                <span className="font-mono font-semibold">
                  {formatearDinero(fp.totalCentavos)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 space-y-2">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
            <span>Insumos con stock bajo</span>
            <AlertTriangle className="h-4 w-4 text-destructive" />
          </div>
          <p className="text-2xl font-bold text-destructive">
            {data.insumosBajoStock.length}
          </p>
          <Link
            href="/panel/inventario"
            className="text-xs text-primary font-medium hover:underline inline-block"
          >
            Ver inventario →
          </Link>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 space-y-2">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
            <span>Helado del día (7 días)</span>
            <Sparkles className="h-4 w-4 text-accent-foreground" />
          </div>
          <p className="text-lg font-bold truncate">
            {data.heladoDelDia ? data.heladoDelDia.nombre : 'Sin ventas aún'}
          </p>
          <p className="text-xs text-muted-foreground">
            {data.heladoDelDia
              ? `${data.heladoDelDia.unidades} unidad(es) vendidas`
              : 'Registra una venta de sabor'}
          </p>
        </div>
      </div>

      {/* Gráficos y Top 5 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
          <h2 className="font-bold text-sm">Total por forma de pago (hoy, USD)</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartPagos}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="metodo" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(val) => [`$${Number(val).toFixed(2)}`, 'Total']} />
                <Bar dataKey="usd" fill="var(--primary)" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
          <h2 className="font-bold text-sm">Top 5 productos más vendidos</h2>
          {data.topProductos.length === 0 ? (
            <p className="text-sm text-muted-foreground py-12 text-center">
              Aún no hay ventas registradas para mostrar el ranking.
            </p>
          ) : (
            <div className="space-y-3">
              {data.topProductos.map((p, idx) => (
                <div
                  key={p.productoId}
                  className="flex items-center justify-between gap-3 rounded-xl bg-muted/40 px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="h-6 w-6 rounded-full bg-primary/15 text-primary text-xs font-bold inline-flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <span className="text-sm font-medium truncate">
                      {p.nombreProducto}
                    </span>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold font-mono">{p.unidades} uds</p>
                    <p className="text-[11px] text-muted-foreground font-mono">
                      {formatearDinero(p.totalCentavos)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Ventas por empleado (hoy) */}
      <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
        <h2 className="font-bold text-sm">Ventas por empleado (hoy)</h2>
        {!data.ventasPorEmpleado || data.ventasPorEmpleado.length === 0 ? (
          <p className="text-sm text-muted-foreground py-4">
            Aún no hay ventas registradas hoy por ningún empleado.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {data.ventasPorEmpleado.map((emp) => (
              <div
                key={emp.usuarioId}
                className="rounded-xl border border-border bg-muted/30 p-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-sm truncate">{emp.nombre}</p>
                  <p className="text-xs text-muted-foreground capitalize">
                    {emp.rol === 'admin' ? 'Administrador' : 'Cajero'} · {emp.cantidadVentas}{' '}
                    venta(s)
                  </p>
                </div>
                <p className="text-base font-bold font-mono text-primary shrink-0">
                  {formatearDinero(emp.totalCentavos)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Lista rápida de insumos bajos */}
      {data.insumosBajoStock.length > 0 && (
        <div className="rounded-2xl border border-destructive/30 bg-card p-5 space-y-3">
          <h2 className="font-bold text-sm text-destructive flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            Insumos que requieren reposición
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {data.insumosBajoStock.map((i) => (
              <div
                key={i.id}
                className="rounded-xl border border-border bg-muted/30 p-3 text-xs space-y-1"
              >
                <p className="font-semibold text-sm">{i.nombre}</p>
                <p className="text-muted-foreground">
                  Actual: <strong className="text-destructive">{i.stockActual}</strong> / Mín:{' '}
                  {i.stockMinimo} {i.unidad}
                </p>
                <p className="text-primary font-medium">
                  Sugerencia: ingresar +{i.sugerenciaReposicion} {i.unidad}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
      {/* Modal Cierre de Caja / Arqueo de Turno */}
      {cierreOpen && (() => {
        const efectivoEsperado =
          data.totalPorFormaPago.find((p) => p.formaPago === 'efectivo')
            ?.totalCentavos ?? 0;
        const tarjetaTotal =
          data.totalPorFormaPago.find((p) => p.formaPago === 'tarjeta')
            ?.totalCentavos ?? 0;
        const transfTotal =
          data.totalPorFormaPago.find((p) => p.formaPago === 'transferencia')
            ?.totalCentavos ?? 0;
        const contadoCentavos = Math.round(
          (Number(efectivoContadoUsd.replace(',', '.')) || 0) * 100,
        );
        const diferencia = contadoCentavos - efectivoEsperado;
        let diffClass = 'text-destructive';
        let diffLabel = `Faltante ${formatearDinero(diferencia)}`;
        if (diferencia === 0) {
          diffClass = 'text-emerald-700';
          diffLabel = 'Cuadrado ($0.00)';
        } else if (diferencia > 0) {
          diffClass = 'text-amber-700';
          diffLabel = `Sobrante +${formatearDinero(diferencia)}`;
        }

        return (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
            <div className="printable-receipt w-full max-w-lg rounded-2xl bg-card border border-border p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <h2 className="text-lg font-bold">Cierre de Caja · La Rosinelda</h2>
                  <p className="text-xs text-muted-foreground">
                    Fecha: {data.fecha} · Responsable: {userName}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCierreOpen(false)}
                  className="no-print p-2 rounded-lg hover:bg-muted cursor-pointer"
                  aria-label="Cerrar"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Ventas completadas hoy</span>
                  <span className="font-bold">{data.ventasDia.cantidad}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Efectivo esperado en gaveta</span>
                  <span className="font-mono font-bold">
                    {formatearDinero(efectivoEsperado)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Vouchers Tarjeta</span>
                  <span className="font-mono">{formatearDinero(tarjetaTotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Transferencias</span>
                  <span className="font-mono">{formatearDinero(transfTotal)}</span>
                </div>
                <div className="flex justify-between text-base font-bold pt-2 border-t border-border">
                  <span>Total recaudado del día</span>
                  <span className="font-mono text-primary">
                    {formatearDinero(data.ventasDia.totalCentavos)}
                  </span>
                </div>
              </div>

              {/* Arqueo de efectivo físico */}
              <div className="rounded-xl bg-muted/50 border border-border p-4 space-y-2">
                <label
                  htmlFor="arqueo-efectivo"
                  className="text-xs font-semibold block"
                >
                  Efectivo físico contado en gaveta (USD)
                </label>
                <input
                  id="arqueo-efectivo"
                  type="number"
                  step="0.01"
                  min="0"
                  value={efectivoContadoUsd}
                  onChange={(e) => setEfectivoContadoUsd(e.target.value)}
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm font-mono"
                />
                <div className="flex items-center justify-between text-xs pt-1">
                  <span>Diferencia de arqueo:</span>
                  <span className={`font-mono font-bold ${diffClass}`}>
                    {diffLabel}
                  </span>
                </div>
              </div>

              {data.ventasPorEmpleado && data.ventasPorEmpleado.length > 0 && (
                <div className="space-y-1.5 text-xs border-t border-border pt-3">
                  <p className="font-semibold text-foreground">Desglose por empleado:</p>
                  {data.ventasPorEmpleado.map((e) => (
                    <div key={e.usuarioId} className="flex justify-between">
                      <span>
                        {e.nombre} ({e.cantidadVentas} vtas)
                      </span>
                      <span className="font-mono font-semibold">
                        {formatearDinero(e.totalCentavos)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="no-print flex flex-wrap justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCierreOpen(false)}
                  className="rounded-xl border border-border px-4 py-2 text-sm cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2 text-sm font-semibold hover:bg-muted cursor-pointer"
                >
                  <Printer className="h-4 w-4" />
                  Imprimir
                </button>
                {!data.cajaCerradaHoy && (
                  <button
                    type="button"
                    disabled={cierreLoading}
                    onClick={() => {
                      void handleCierreAccion('cerrar');
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-destructive px-4 py-2 text-sm font-semibold text-destructive-foreground hover:opacity-90 cursor-pointer disabled:opacity-50"
                  >
                    <Lock className="h-4 w-4" />
                    {cierreLoading ? 'Cerrando...' : 'Cerrar caja por hoy'}
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
