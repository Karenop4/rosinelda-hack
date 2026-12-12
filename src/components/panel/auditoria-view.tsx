'use client';

import { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { formatearDinero } from '@/lib/money';

const ENTIDAD_LABELS: Record<string, string> = {
  usuarios: 'Usuario',
  productos: 'Producto',
  insumos: 'Insumo',
  ventas: 'Venta',
  facturas: 'Factura',
  intentos_pago: 'Pago',
  configuracion: 'Configuración',
  categorias: 'Categoría',
  promociones: 'Promoción',
};

const ACCION_LABELS: Record<string, string> = {
  crear: 'Registrado',
  editar: 'Actualizado',
  desactivar: 'Desactivado',
  anular: 'Anulado',
  login: 'Inicio de sesión',
  login_fallido: 'Intento fallido',
  logout: 'Cierre de sesión',
  ingreso_stock: 'Ingreso de stock',
  ajuste_stock: 'Ajuste de stock',
  cambio_configuracion: 'Cambio de configuración',
};

function formatHumanDetail(r: AuditRow): string {
  if (r.motivo) return r.motivo;
  if (!r.despues) {
    if (r.accion === 'login') return 'Acceso concedido al panel';
    if (r.accion === 'logout') return 'Sesión cerrada correctamente';
    return 'Operación completada';
  }
  try {
    const obj = JSON.parse(r.despues) as Record<string, unknown>;
    const parts: string[] = [];
    if (typeof obj.facturaNumero === 'string') parts.push(`Factura ${obj.facturaNumero}`);
    if (typeof obj.nombre === 'string') parts.push(obj.nombre);
    if (typeof obj.titulo === 'string') parts.push(obj.titulo);
    if (typeof obj.totalCentavos === 'number') {
      parts.push(`Total ${formatearDinero(obj.totalCentavos)}`);
    }
    if (typeof obj.formaPago === 'string') parts.push(`Pago: ${obj.formaPago}`);
    if (typeof obj.cantidad === 'number') parts.push(`Cantidad: ${obj.cantidad}`);
    if (typeof obj.stockResultante === 'number') {
      parts.push(`Stock resultante: ${obj.stockResultante}`);
    }
    if (parts.length > 0) return parts.join(' · ');
  } catch {
    // Si no es JSON, mostrar texto plano
  }
  return r.despues;
}

function formatLocalDate(raw: string): string {
  const iso = raw.includes('T') ? raw : `${raw.replace(' ', 'T')}Z`;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleString('es-EC', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

interface AuditRow {
  id: number;
  entidad: string;
  entidadId: string | null;
  accion: string;
  usuarioId: number | null;
  usuarioEmail: string | null;
  rol: string | null;
  antes: string | null;
  despues: string | null;
  motivo: string | null;
  ip: string | null;
  createdAt: string;
}

export function AuditoriaView() {
  const [registros, setRegistros] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [entidad, setEntidad] = useState('');
  const [accion, setAccion] = useState('');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('pageSize', '20');
      if (entidad) params.set('entidad', entidad);
      if (accion) params.set('accion', accion);
      if (desde) params.set('desde', desde);
      if (hasta) params.set('hasta', hasta);

      const res = await fetch(`/api/auditoria?${params.toString()}`);
      if (!res.ok) throw new Error('Error al cargar bitácora');
      const data = await res.json();
      setRegistros(data.registros ?? []);
      setTotalPages(data.pagination?.totalPages ?? 1);
      setTotal(data.pagination?.total ?? 0);
    } catch {
      toast.error('No se pudo cargar la bitácora de auditoría.');
    } finally {
      setLoading(false);
    }
  }, [page, entidad, accion, desde, hasta]);

  useEffect(() => {
    let active = true;
    (async () => {
      if (active) await fetchLogs();
    })();
    return () => {
      active = false;
    };
  }, [fetchLogs]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-[#3E2723]">
            <ShieldCheck className="h-6 w-6 text-[#B71C1C]" />
            Bitácora de Auditoría
          </h1>
          <p className="text-sm text-[#5D4037]">
            Registro inmutable de operaciones críticas ({total} eventos).
          </p>
        </div>
        <button
          type="button"
          onClick={() => void fetchLogs()}
          className="inline-flex items-center gap-2 rounded-lg border border-[#D7CCC8] bg-white px-3 py-2 text-sm font-medium text-[#3E2723] hover:bg-[#FFF8E1]"
        >
          <RefreshCw className="h-4 w-4" />
          Actualizar
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E0D6CC] bg-white p-4 sm:grid-cols-4">
        <select
          aria-label="Filtrar por entidad"
          value={entidad}
          onChange={(e) => {
            setEntidad(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
        >
          <option value="">Todas las entidades</option>
          <option value="usuarios">usuarios</option>
          <option value="productos">productos</option>
          <option value="insumos">insumos</option>
          <option value="ventas">ventas</option>
          <option value="facturas">facturas</option>
          <option value="intentos_pago">intentos_pago</option>
          <option value="configuracion">configuracion</option>
        </select>

        <select
          aria-label="Filtrar por acción"
          value={accion}
          onChange={(e) => {
            setAccion(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
        >
          <option value="">Todas las acciones</option>
          <option value="crear">crear</option>
          <option value="editar">editar</option>
          <option value="desactivar">desactivar</option>
          <option value="anular">anular</option>
          <option value="login">login</option>
          <option value="login_fallido">login_fallido</option>
          <option value="logout">logout</option>
          <option value="ingreso_stock">ingreso_stock</option>
          <option value="ajuste_stock">ajuste_stock</option>
          <option value="cambio_configuracion">cambio_configuracion</option>
        </select>

        <input
          type="date"
          aria-label="Desde"
          value={desde}
          onChange={(e) => {
            setDesde(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
        />

        <input
          type="date"
          aria-label="Hasta"
          value={hasta}
          onChange={(e) => {
            setHasta(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
        />
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#E0D6CC] bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E0D6CC] bg-[#FFF8E1] text-xs uppercase text-[#5D4037]">
            <tr>
              <th className="px-4 py-3">Fecha y hora</th>
              <th className="px-4 py-3">Usuario</th>
              <th className="px-4 py-3">Módulo</th>
              <th className="px-4 py-3">Acción</th>
              <th className="px-4 py-3">Descripción</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFEBE9]">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-[#8D6E63]">
                  Cargando registros...
                </td>
              </tr>
            ) : registros.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-[#8D6E63]">
                  Sin eventos de auditoría para los filtros seleccionados.
                </td>
              </tr>
            ) : (
              registros.map((r) => (
                <tr key={r.id} className="hover:bg-[#FFFDF7]">
                  <td className="whitespace-nowrap px-4 py-2.5 text-xs text-[#5D4037]">
                    {formatLocalDate(r.createdAt)}
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="font-medium text-[#3E2723]">
                      {r.usuarioEmail ?? 'Sistema'}
                    </div>
                    {r.rol && (
                      <span className="text-xs text-[#8D6E63]">
                        {r.rol === 'admin' ? 'Administrador' : 'Cajero'}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-xs font-medium text-[#3E2723]">
                    {ENTIDAD_LABELS[r.entidad] ?? r.entidad}
                    {r.entidadId ? ` #${r.entidadId}` : ''}
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="rounded-full bg-[#EFEBE9] px-2.5 py-0.5 text-xs font-semibold text-[#3E2723]">
                      {ACCION_LABELS[r.accion] ?? r.accion}
                    </span>
                  </td>
                  <td className="max-w-md px-4 py-2.5 text-xs text-[#5D4037]">
                    {formatHumanDetail(r)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-sm text-[#5D4037]">
        <span>
          Página {page} de {totalPages}
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 rounded-lg border border-[#D7CCC8] bg-white px-3 py-1.5 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" /> Anterior
          </button>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex items-center gap-1 rounded-lg border border-[#D7CCC8] bg-white px-3 py-1.5 disabled:opacity-40"
          >
            Siguiente <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
