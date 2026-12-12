'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { Search, Receipt, Eye, ChevronLeft, ChevronRight } from 'lucide-react';
import { formatearDinero } from '@/lib/money';

interface FacturaRow {
  id: number;
  numero: string;
  totalCentavos: number;
  formaPago: string;
  estado: 'emitida' | 'anulada';
  createdAt: string;
  clienteNombre: string;
  clienteIdentificacion: string;
}

export function FacturasList() {
  const [facturas, setFacturas] = useState<FacturaRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [estado, setEstado] = useState('');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (estado) params.set('estado', estado);
      if (desde) params.set('desde', desde);
      if (hasta) params.set('hasta', hasta);
      params.set('page', String(page));
      params.set('pageSize', '10');

      const res = await fetch(`/api/facturas?${params.toString()}`, {
        cache: 'no-store',
      });
      const data = await res.json();
      setFacturas(data.facturas ?? []);
      setTotalPages(data.pagination?.totalPages ?? 1);
      setTotal(data.pagination?.total ?? 0);
    } catch {
      toast.error('No se pudo cargar el listado de facturas.');
    } finally {
      setLoading(false);
    }
  }, [q, estado, desde, hasta, page]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Facturas Emitidas</h1>
        <p className="text-sm text-muted-foreground">
          Filtra por número, cliente, estado o rango de fechas. Total encontradas: {total}.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
        <div className="relative lg:col-span-5">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Buscar por número, cliente o cédula/RUC..."
            className="w-full rounded-xl border border-input bg-card pl-10 pr-4 py-2.5 text-sm"
          />
        </div>
        <select
          value={estado}
          onChange={(e) => {
            setEstado(e.target.value);
            setPage(1);
          }}
          className="lg:col-span-2 rounded-xl border border-input bg-card px-3 py-2.5 text-sm"
        >
          <option value="">Todos los estados</option>
          <option value="emitida">Emitidas</option>
          <option value="anulada">Anuladas</option>
        </select>
        <input
          type="date"
          aria-label="Fecha desde"
          value={desde}
          onChange={(e) => {
            setDesde(e.target.value);
            setPage(1);
          }}
          className="lg:col-span-2 rounded-xl border border-input bg-card px-3 py-2.5 text-sm"
        />
        <input
          type="date"
          aria-label="Fecha hasta"
          value={hasta}
          onChange={(e) => {
            setHasta(e.target.value);
            setPage(1);
          }}
          className="lg:col-span-3 rounded-xl border border-input bg-card px-3 py-2.5 text-sm"
        />
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-14 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : facturas.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-12 text-center space-y-2">
          <Receipt className="h-8 w-8 text-muted-foreground mx-auto" />
          <p className="text-sm text-muted-foreground">
            No se encontraron facturas con esos filtros.
          </p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-border bg-card">
            <table className="w-full text-sm text-left">
              <thead className="bg-muted/60 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Número</th>
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-4 py-3">Cliente</th>
                  <th className="px-4 py-3">Pago</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {facturas.map((f) => (
                  <tr key={f.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 font-mono font-semibold">{f.numero}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                      {new Date(f.createdAt).toLocaleString('es-EC')}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{f.clienteNombre}</p>
                      <p className="text-xs text-muted-foreground font-mono">
                        {f.clienteIdentificacion}
                      </p>
                    </td>
                    <td className="px-4 py-3 capitalize">{f.formaPago}</td>
                    <td className="px-4 py-3 font-mono font-bold">
                      {formatearDinero(f.totalCentavos)}
                    </td>
                    <td className="px-4 py-3">
                      {f.estado === 'emitida' ? (
                        <span className="rounded-full bg-secondary/30 px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">
                          Emitida
                        </span>
                      ) : (
                        <span className="rounded-full bg-destructive/15 px-2.5 py-0.5 text-xs font-semibold text-destructive">
                          Anulada
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/panel/facturas/${f.id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-muted px-3 py-1.5 text-xs font-semibold hover:bg-primary hover:text-primary-foreground transition"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Ver / Imprimir
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Paginación */}
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              Página <strong className="text-foreground">{page}</strong> de{' '}
              <strong className="text-foreground">{totalPages}</strong> ({total} facturas)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-xl border border-border bg-card px-3 py-2 font-medium text-foreground hover:bg-muted disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
                Anterior
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-xl border border-border bg-card px-3 py-2 font-medium text-foreground hover:bg-muted disabled:opacity-40 cursor-pointer"
              >
                Siguiente
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
