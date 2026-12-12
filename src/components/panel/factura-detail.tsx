'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { ArrowLeft, Printer, Ban, AlertTriangle, FileCode2 } from 'lucide-react';
import { formatearDinero } from '@/lib/money';

interface FacturaDetailData {
  factura: {
    id: number;
    numero: string;
    subtotalCentavos: number;
    descuentoCentavos: number;
    baseImponibleCentavos: number;
    ivaPorcentajeBp: number;
    ivaCentavos: number;
    totalCentavos: number;
    formaPago: string;
    estado: 'emitida' | 'anulada';
    motivoAnulacion: string | null;
    anuladaPorNombre: string | null;
    anuladaAt: string | null;
    createdAt: string;
    claveAccesoSri?: string;
  };
  cliente: {
    nombre: string;
    identificacion: string;
    tipoIdentificacion: string;
    direccion: string | null;
  };
  lineas: Array<{
    id: number;
    nombreProducto: string;
    precioUnitarioCentavos: number;
    cantidad: number;
    totalLineaCentavos: number;
  }>;
  local: {
    nombre: string;
    ruc: string;
    direccion: string;
    telefono: string;
  };
  qrDataUrl: string;
}

export function FacturaDetailView({
  facturaId,
  isAdmin,
}: {
  facturaId: number;
  isAdmin: boolean;
}) {
  const [data, setData] = useState<FacturaDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [printMode, setPrintMode] = useState<'ticket80' | 'a4'>('ticket80');

  // Modal anulación
  const [voidModal, setVoidModal] = useState(false);
  const [motivo, setMotivo] = useState('');
  const [voiding, setVoiding] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/facturas/${facturaId}`, { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error?.message || 'No se encontró la factura.');
        return;
      }
      setData(json);
    } catch {
      toast.error('Error al cargar la factura.');
    } finally {
      setLoading(false);
    }
  }, [facturaId]);

  useEffect(() => {
    const id = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(id);
  }, [load]);

  async function handleVoid(e: React.FormEvent) {
    e.preventDefault();
    setVoiding(true);
    try {
      const res = await fetch(`/api/facturas/${facturaId}/anular`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ motivo }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error?.message || 'No se pudo anular la factura.');
        return;
      }
      toast.success('Factura anulada y stock devuelto al inventario.');
      setVoidModal(false);
      setMotivo('');
      await load();
    } finally {
      setVoiding(false);
    }
  }

  if (loading) {
    return <div className="h-96 rounded-2xl bg-muted animate-pulse max-w-xl mx-auto" />;
  }

  if (!data) {
    return (
      <div className="text-center py-12 space-y-3">
        <p className="text-muted-foreground">Factura no encontrada.</p>
        <Link href="/panel/facturas" className="text-primary underline text-sm">
          Volver al listado
        </Link>
      </div>
    );
  }

  const { factura, cliente, lineas, local, qrDataUrl } = data;

  return (
    <div className="space-y-6">
      {/* Barra de acciones (oculta al imprimir) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/panel/facturas"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver a facturas
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-border bg-card p-1 text-xs">
            <button
              type="button"
              onClick={() => setPrintMode('ticket80')}
              className={`rounded-lg px-3 py-1.5 font-medium cursor-pointer ${
                printMode === 'ticket80'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground'
              }`}
            >
              Ticket 80 mm
            </button>
            <button
              type="button"
              onClick={() => setPrintMode('a4')}
              className={`rounded-lg px-3 py-1.5 font-medium cursor-pointer ${
                printMode === 'a4'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground'
              }`}
            >
              Hoja A4
            </button>
          </div>

          <a
            href={`/api/facturas/${factura.id}/xml`}
            download
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2 text-sm font-semibold hover:bg-muted transition"
          >
            <FileCode2 className="h-4 w-4 text-primary" />
            XML SRI (Beta)
          </a>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            Imprimir
          </button>

          {isAdmin && factura.estado === 'emitida' && (
            <button
              type="button"
              onClick={() => setVoidModal(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-2 text-sm font-semibold text-destructive hover:bg-destructive hover:text-destructive-foreground transition cursor-pointer"
            >
              <Ban className="h-4 w-4" />
              Anular factura
            </button>
          )}
        </div>
      </div>

      {/* Comprobante imprimible */}
      <article
        className={`printable-receipt relative mx-auto rounded-2xl border border-border bg-white text-black p-6 shadow-sm ${
          printMode === 'ticket80' ? 'max-w-[340px] text-xs' : 'max-w-2xl text-sm'
        }`}
      >
        {factura.estado === 'anulada' && (
          <div className="mb-4 rounded-xl border-2 border-red-600 bg-red-50 p-3 text-center text-red-700">
            <p className="text-lg font-black tracking-widest">ANULADA</p>
            <p className="text-xs mt-1">Motivo: {factura.motivoAnulacion}</p>
            {factura.anuladaPorNombre && (
              <p className="text-[11px] opacity-80">
                Por {factura.anuladaPorNombre} ·{' '}
                {factura.anuladaAt
                  ? new Date(factura.anuladaAt).toLocaleString('es-EC')
                  : ''}
              </p>
            )}
          </div>
        )}

        <div className="text-center space-y-1 border-b border-dashed border-neutral-300 pb-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/vibe/logo.svg"
            alt={local.nombre}
            className="h-10 mx-auto object-contain"
          />
          <p className="font-bold text-base">{local.nombre}</p>
          <p className="text-neutral-600">RUC: {local.ruc} (Ficticio)</p>
          <p className="text-neutral-600">{local.direccion}</p>
          {local.telefono && <p className="text-neutral-600">Tel: {local.telefono}</p>}
        </div>

        <div className="py-3 border-b border-dashed border-neutral-300 space-y-1">
          <div className="flex justify-between">
            <span className="text-neutral-600">Comprobante:</span>
            <span className="font-mono font-bold">{factura.numero}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-neutral-600">Fecha:</span>
            <span>{new Date(factura.createdAt).toLocaleString('es-EC')}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-neutral-600">Cliente:</span>
            <span className="font-medium text-right">{cliente.nombre}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-neutral-600">Identificación:</span>
            <span className="font-mono">{cliente.identificacion}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-neutral-600">Forma de pago:</span>
            <span className="capitalize font-medium">{factura.formaPago}</span>
          </div>
        </div>

        <table className="w-full my-3">
          <thead>
            <tr className="border-b border-neutral-300 text-neutral-600">
              <th className="py-1 text-left">Cant.</th>
              <th className="py-1 text-left">Producto</th>
              <th className="py-1 text-right">P.Unit</th>
              <th className="py-1 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {lineas.map((l) => (
              <tr key={l.id}>
                <td className="py-1.5 font-mono">{l.cantidad}</td>
                <td className="py-1.5">{l.nombreProducto}</td>
                <td className="py-1.5 text-right font-mono">
                  {formatearDinero(l.precioUnitarioCentavos)}
                </td>
                <td className="py-1.5 text-right font-mono font-medium">
                  {formatearDinero(l.totalLineaCentavos)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="border-t border-dashed border-neutral-300 pt-3 space-y-1">
          <div className="flex justify-between">
            <span className="text-neutral-600">Subtotal</span>
            <span className="font-mono">{formatearDinero(factura.subtotalCentavos)}</span>
          </div>
          {factura.descuentoCentavos > 0 && (
            <div className="flex justify-between text-emerald-700">
              <span>Descuento</span>
              <span className="font-mono">
                -{formatearDinero(factura.descuentoCentavos)}
              </span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-neutral-600">Base imponible</span>
            <span className="font-mono">
              {formatearDinero(factura.baseImponibleCentavos)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-neutral-600">
              IVA ({(factura.ivaPorcentajeBp / 100).toFixed(0)}%)
            </span>
            <span className="font-mono">{formatearDinero(factura.ivaCentavos)}</span>
          </div>
          <div className="flex justify-between text-base font-bold pt-1 border-t border-neutral-300">
            <span>TOTAL</span>
            <span className="font-mono">{formatearDinero(factura.totalCentavos)}</span>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-dashed border-neutral-300 text-center space-y-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={qrDataUrl}
            alt={`QR ${factura.numero}`}
            className="w-28 h-28 mx-auto"
          />
          {factura.claveAccesoSri && (
            <div className="text-[10px] text-neutral-600 break-all font-mono px-2">
              <p className="font-sans font-semibold text-neutral-700">
                Clave de Acceso SRI (Beta · Ambiente Pruebas)
              </p>
              <p>{factura.claveAccesoSri}</p>
            </div>
          )}
          <p className="text-[11px] font-semibold text-neutral-700">
            Comprobante de demostración — sin validez tributaria
          </p>
        </div>
      </article>

      {/* Modal Anulación */}
      {voidModal && (
        <div className="no-print fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-card border border-border p-6 shadow-xl">
            <div className="flex items-start gap-3 mb-4">
              <AlertTriangle className="h-6 w-6 text-destructive shrink-0 mt-0.5" />
              <div>
                <h2 className="text-lg font-bold">Anular factura {factura.numero}</h2>
                <p className="text-xs text-muted-foreground mt-1">
                  Esta acción devolverá automáticamente los insumos descontados al inventario y
                  excluirá la venta de los reportes. No se puede deshacer.
                </p>
              </div>
            </div>
            <form onSubmit={handleVoid} className="space-y-4">
              <div>
                <label className="text-xs font-medium block mb-1">
                  Motivo de anulación (mínimo 10 caracteres) *
                </label>
                <textarea
                  required
                  minLength={10}
                  rows={3}
                  value={motivo}
                  onChange={(e) => setMotivo(e.target.value)}
                  placeholder="Ej. Error en el pedido solicitado por el cliente"
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  disabled={voiding}
                  onClick={() => setVoidModal(false)}
                  className="rounded-xl border border-border px-4 py-2 text-sm cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={voiding}
                  className="rounded-xl bg-destructive px-4 py-2 text-sm font-semibold text-destructive-foreground cursor-pointer disabled:opacity-50"
                >
                  {voiding ? 'Anulando...' : 'Confirmar anulación'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
