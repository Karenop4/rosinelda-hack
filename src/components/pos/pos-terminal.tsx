'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import {
  ShoppingCart,
  Search,
  Plus,
  Minus,
  Trash2,
  CreditCard,
  Banknote,
  ArrowLeftRight,
  CheckCircle2,
  Printer,
  RotateCcw,
  UserPlus,
  X,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { calcularTotales, formatearDinero, type DescuentoInput } from '@/lib/money';
import { IceCreamBuilderModal } from './ice-cream-builder';

interface Producto {
  id: number;
  categoriaId: number;
  categoriaNombre: string;
  categoriaTipo?: string;
  nombre: string;
  precioCentavos: number;
  imagenUrl: string | null;
  activo: number;
  disponible: boolean;
}

interface Categoria {
  id: number;
  nombre: string;
}

interface Cliente {
  id: number;
  tipoIdentificacion: 'cedula' | 'ruc' | 'consumidor_final';
  identificacion: string;
  nombre: string;
  email?: string | null;
  telefono?: string | null;
  direccion?: string | null;
  comprasCompletadas?: number;
}

interface CartItem {
  producto: Producto;
  cantidad: number;
}

interface SaleResult {
  venta: { id: number; totalCentavos: number; formaPago: string };
  factura: { id: number; numero: string };
  vueltoCentavos: number;
}

function newCheckoutId(): string {
  return globalThis.crypto.randomUUID();
}

export function PosTerminal() {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [ivaBp, setIvaBp] = useState<number>(1500);
  const [fidelidadActiva, setFidelidadActiva] = useState(true);
  const [fidelidadMeta, setFidelidadMeta] = useState(10);
  const [fidelidadPremioCentavos, setFidelidadPremioCentavos] = useState(150);
  const [cajaCerradaHoy, setCajaCerradaHoy] = useState(false);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<number | 'all'>('all');

  // Carrito
  const [cart, setCart] = useState<CartItem[]>([]);
  const [checkoutId, setCheckoutId] = useState<string>(() => newCheckoutId());
  const [mobileCartOpen, setMobileCartOpen] = useState(false);
  const [builderOpen, setBuilderOpen] = useState(false);

  // Descuento
  const [descTipo, setDescTipo] = useState<'ninguno' | 'porcentaje' | 'monto'>('ninguno');
  const [descValor, setDescValor] = useState('');

  // Cliente (búsqueda dinámica)
  const [selectedCliente, setSelectedCliente] = useState<Cliente | null>(null);
  const [clientQuery, setClientQuery] = useState('');
  const [clientResults, setClientResults] = useState<Cliente[]>([]);
  const [clientSearching, setClientSearching] = useState(false);
  const [newClientModal, setNewClientModal] = useState(false);
  const [cliTipo, setCliTipo] = useState<'cedula' | 'ruc'>('cedula');
  const [cliIdent, setCliIdent] = useState('');
  const [cliNombre, setCliNombre] = useState('');
  const [cliEmail, setCliEmail] = useState('');
  const [cliTelefono, setCliTelefono] = useState('');
  const [cliDireccion, setCliDireccion] = useState('');
  const [matchedClient, setMatchedClient] = useState<Cliente | null>(null);
  const [searchingClient, setSearchingClient] = useState(false);

  // Cobro
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [payMethod, setPayMethod] = useState<'efectivo' | 'tarjeta' | 'transferencia'>('efectivo');
  const [montoRecibidoUsd, setMontoRecibidoUsd] = useState('');
  const [tarjetaUltimos4, setTarjetaUltimos4] = useState('');
  const [referencia, setReferencia] = useState('');
  const [processing, setProcessing] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [saleResult, setSaleResult] = useState<SaleResult | null>(null);

  const loadPosData = useCallback(async () => {
    try {
      const [pRes, cRes, cfgRes] = await Promise.all([
        fetch('/api/productos', { cache: 'no-store' }),
        fetch('/api/categorias', { cache: 'no-store' }),
        fetch('/api/configuracion', { cache: 'no-store' }),
      ]);
      const [pData, cData, cfgData] = await Promise.all([
        pRes.json(),
        cRes.json(),
        cfgRes.json(),
      ]);

      const activeProds: Producto[] = (pData.productos ?? []).filter(
        (p: Producto) => p.activo === 1,
      );
      setProductos(activeProds);
      setCategorias(cData.categorias ?? []);
      const cfg = cfgData?.configuracion ?? {};
      const loadedIva = Number(cfg.iva_bp ?? '1500');
      if (Number.isFinite(loadedIva)) setIvaBp(loadedIva);
      if (cfg.fidelidad_activa !== undefined) setFidelidadActiva(cfg.fidelidad_activa === '1');
      if (cfg.fidelidad_meta) setFidelidadMeta(Math.max(2, Number(cfg.fidelidad_meta) || 10));
      if (cfg.fidelidad_premio_centavos) {
        setFidelidadPremioCentavos(Math.max(25, Number(cfg.fidelidad_premio_centavos) || 150));
      }
      const todayEc = new Date(Date.now() - 5 * 3600000).toISOString().slice(0, 10);
      setCajaCerradaHoy(cfg.caja_cerrada_fecha === todayEc);

      // Sincronizar precios en carrito si cambiaron en el catálogo
      setCart((prev) =>
        prev.map((item) => {
          const fresh = activeProds.find((p) => p.id === item.producto.id);
          return fresh ? { ...item, producto: fresh } : item;
        }),
      );
    } catch {
      toast.error('No se pudo cargar el punto de venta.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadPosData();
    }, 0);
    const onFocus = () => {
      void loadPosData();
    };
    window.addEventListener('focus', onFocus);
    return () => {
      clearTimeout(id);
      window.removeEventListener('focus', onFocus);
    };
  }, [loadPosData]);

  const descuentoInput: DescuentoInput = useMemo(() => {
    const num = Number(descValor.replace(',', '.'));
    if (!Number.isFinite(num) || num <= 0 || descTipo === 'ninguno') {
      return { tipo: 'ninguno' };
    }
    if (descTipo === 'porcentaje') {
      return { tipo: 'porcentaje', valorBp: Math.min(10000, Math.round(num * 100)) };
    }
    return { tipo: 'monto', valorCentavos: Math.round(num * 100) };
  }, [descTipo, descValor]);

  const totales = useMemo(
    () =>
      calcularTotales(
        cart.map((i) => ({
          precioUnitarioCentavos: i.producto.precioCentavos,
          cantidad: i.cantidad,
        })),
        descuentoInput,
        ivaBp,
      ),
    [cart, descuentoInput, ivaBp],
  );

  function addToCart(prod: Producto) {
    if (!prod.disponible) return;
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.producto.id === prod.id);
      if (idx >= 0) {
        return prev.map((item, i) =>
          i === idx ? { ...item, cantidad: item.cantidad + 1 } : item,
        );
      }
      return [...prev, { producto: prod, cantidad: 1 }];
    });
  }

  function updateQty(productoId: number, delta: number) {
    setCart((prev) =>
      prev
        .map((item) =>
          item.producto.id === productoId
            ? { ...item, cantidad: item.cantidad + delta }
            : item,
        )
        .filter((item) => item.cantidad > 0),
    );
  }

  function resetSale() {
    setCart([]);
    setDescTipo('ninguno');
    setDescValor('');
    setSelectedCliente(null);
    setClientQuery('');
    setClientResults([]);
    setMontoRecibidoUsd('');
    setTarjetaUltimos4('');
    setReferencia('');
    setPayError(null);
    setSaleResult(null);
    setPayModalOpen(false);
    setCheckoutId(newCheckoutId());
    void loadPosData();
  }

  // Búsqueda dinámica de clientes al escribir
  useEffect(() => {
    const q = clientQuery.trim();
    if (q.length < 2) {
      setClientResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setClientSearching(true);
      try {
        const res = await fetch(`/api/clientes?q=${encodeURIComponent(q)}`, {
          cache: 'no-store',
        });
        const data = await res.json();
        const found: Cliente[] = (data.clientes ?? []).filter(
          (c: Cliente) => c.identificacion !== '9999999999999',
        );
        setClientResults(found);

        // Si escribió una cédula/RUC completa (10 o 13 dígitos) y no existe, abrir formulario automáticamente
        const digits = q.replace(/\D/g, '');
        if (
          found.length === 0 &&
          digits === q &&
          (digits.length === 10 || digits.length === 13)
        ) {
          setCliTipo(digits.length === 13 ? 'ruc' : 'cedula');
          setCliIdent(digits);
          setCliNombre('');
          setCliEmail('');
          setCliTelefono('');
          setCliDireccion('');
          setMatchedClient(null);
          setNewClientModal(true);
        }
      } finally {
        setClientSearching(false);
      }
    }, 280);

    return () => clearTimeout(timer);
  }, [clientQuery]);

  async function lookupClientByIdent(ident: string) {
    const clean = ident.replace(/\D/g, '').slice(0, 13);
    setCliIdent(clean);
    setMatchedClient(null);

    if (clean.length < 10) return;

    setSearchingClient(true);
    try {
      const res = await fetch(`/api/clientes?q=${encodeURIComponent(clean)}`, {
        cache: 'no-store',
      });
      const data = await res.json();
      const exact = (data.clientes ?? []).find(
        (c: Cliente) => c.identificacion === clean,
      );
      if (exact) {
        setMatchedClient(exact);
        setCliTipo(exact.tipoIdentificacion === 'ruc' ? 'ruc' : 'cedula');
        setCliNombre(exact.nombre);
        setCliEmail(exact.email ?? '');
        setCliTelefono(exact.telefono ?? '');
        setCliDireccion(exact.direccion ?? '');
      }
    } finally {
      setSearchingClient(false);
    }
  }

  async function handleCreateCliente(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    if (matchedClient) {
      setSelectedCliente(matchedClient);
      setClientQuery('');
      setClientResults([]);
      toast.success(`Cliente seleccionado: ${matchedClient.nombre}`);
      setNewClientModal(false);
      return;
    }

    const res = await fetch('/api/clientes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tipoIdentificacion: cliTipo,
        identificacion: cliIdent,
        nombre: cliNombre,
        email: cliEmail,
        telefono: cliTelefono,
        direccion: cliDireccion,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data?.error?.message || 'No se pudo registrar el cliente.');
      return;
    }
    toast.success('Cliente registrado.');
    setSelectedCliente(data.cliente);
    setClientQuery('');
    setClientResults([]);
    setCliIdent('');
    setCliNombre('');
    setCliEmail('');
    setCliTelefono('');
    setCliDireccion('');
    setNewClientModal(false);
  }

  async function handleCheckout(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    if (cart.length === 0 || processing) return;
    setPayError(null);
    setProcessing(true);

    try {
      let pago:
        | { metodo: 'efectivo'; montoRecibidoCentavos: number }
        | { metodo: 'tarjeta'; tarjetaUltimos4: string }
        | { metodo: 'transferencia'; referencia: string };

      if (payMethod === 'efectivo') {
        pago = {
          metodo: 'efectivo',
          montoRecibidoCentavos: Math.round(
            Number(montoRecibidoUsd.replace(',', '.')) * 100,
          ),
        };
      } else if (payMethod === 'tarjeta') {
        pago = { metodo: 'tarjeta', tarjetaUltimos4: tarjetaUltimos4.trim() };
      } else {
        pago = { metodo: 'transferencia', referencia: referencia.trim() };
      }

      const res = await fetch('/api/ventas/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          checkoutId,
          clienteId: selectedCliente?.id,
          lineas: cart.map((i) => ({
            productoId: i.producto.id,
            cantidad: i.cantidad,
          })),
          descuento: descuentoInput,
          pago,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        const msg = data?.error?.message || 'No se pudo completar la venta.';
        setPayError(msg);
        toast.error(msg);
        // Si fue rechazado, generamos un nuevo checkoutId para el reintento
        if (res.status === 402) {
          setCheckoutId(newCheckoutId());
        }
        return;
      }

      setSaleResult({
        venta: data.venta,
        factura: data.factura,
        vueltoCentavos: data.vueltoCentavos ?? 0,
      });
      toast.success(`Venta completada · Factura ${data.factura.numero}`);
      void loadPosData();
    } catch {
      setPayError('Error de conexión al procesar el cobro.');
      toast.error('Error de conexión al procesar el cobro.');
    } finally {
      setProcessing(false);
    }
  }

  const filteredProducts = productos.filter((p) => {
    const matchCat = catFilter === 'all' || p.categoriaId === catFilter;
    const matchSearch = p.nombre.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const recibidoCentavos = Math.round(
    (Number(montoRecibidoUsd.replace(',', '.')) || 0) * 100,
  );
  const vueltoPreview = Math.max(0, recibidoCentavos - totales.totalCentavos);

  const cartPanel = (
    <div className="flex flex-col h-full bg-card border border-border rounded-2xl overflow-hidden">
      <div className="p-4 border-b border-border flex items-center justify-between">
        <h2 className="font-bold flex items-center gap-2">
          <ShoppingCart className="h-4 w-4 text-primary" />
          Pedido actual ({cart.reduce((a, b) => a + b.cantidad, 0)})
        </h2>
        {cart.length > 0 && (
          <button
            type="button"
            onClick={() => setCart([])}
            className="text-xs text-muted-foreground hover:text-destructive cursor-pointer"
          >
            Vaciar
          </button>
        )}
      </div>

      {/* Búsqueda dinámica de cliente + Club Rosinelda */}
      <div className="px-4 py-3 border-b border-border bg-muted/40 space-y-2">
        {selectedCliente ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 py-2">
              <div className="min-w-0">
                <p className="text-xs font-bold truncate">{selectedCliente.nombre}</p>
                <p className="text-[11px] text-muted-foreground font-mono">
                  {selectedCliente.identificacion}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCliente(null)}
                className="text-xs text-muted-foreground hover:text-destructive cursor-pointer"
                title="Cambiar a Consumidor final"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {fidelidadActiva && (
              <div className="rounded-xl bg-accent/25 border border-border px-3 py-2 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold flex items-center gap-1">
                    <Sparkles className="h-3.5 w-3.5 text-primary" />
                    Club Rosinelda
                  </span>
                  <span className="font-mono font-bold">
                    {(selectedCliente.comprasCompletadas ?? 0) % fidelidadMeta} / {fidelidadMeta}{' '}
                    compras
                  </span>
                </div>
                {(selectedCliente.comprasCompletadas ?? 0) >= fidelidadMeta && (
                  <button
                    type="button"
                    onClick={() => {
                      setDescTipo('monto');
                      setDescValor((fidelidadPremioCentavos / 100).toFixed(2));
                      toast.success(
                        `Premio Club Rosinelda aplicado (-${formatearDinero(fidelidadPremioCentavos)})`,
                      );
                    }}
                    className="w-full rounded-lg bg-primary px-2.5 py-1.5 text-[11px] font-bold text-primary-foreground hover:opacity-90 cursor-pointer"
                  >
                    Aplicar premio (-{formatearDinero(fidelidadPremioCentavos)})
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="relative">
            <div className="flex items-center gap-2">
              <input
                type="text"
                aria-label="Buscar cliente por cédula, RUC o nombre"
                value={clientQuery}
                onChange={(e) => setClientQuery(e.target.value)}
                placeholder="Cédula, RUC o nombre (vacío = Consumidor final)"
                className="flex-1 rounded-xl border border-input bg-background px-3 py-2 text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  setCliIdent(clientQuery.replace(/\D/g, '').slice(0, 13));
                  setNewClientModal(true);
                }}
                className="h-9 w-9 inline-flex items-center justify-center rounded-xl border border-border bg-card hover:bg-muted cursor-pointer"
                title="Nuevo cliente"
                aria-label="Nuevo cliente"
              >
                <UserPlus className="h-4 w-4" />
              </button>
            </div>
            {clientQuery.trim().length >= 2 && (
              <div className="absolute z-30 mt-1 w-full rounded-xl border border-border bg-card shadow-lg overflow-hidden text-xs">
                {clientSearching && (
                  <p className="px-3 py-2 text-muted-foreground">Buscando...</p>
                )}
                {!clientSearching &&
                  clientResults.length > 0 &&
                  clientResults.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setSelectedCliente(c);
                        setClientQuery('');
                        setClientResults([]);
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-muted flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="font-medium truncate">{c.nombre}</span>
                      <span className="font-mono text-muted-foreground">{c.identificacion}</span>
                    </button>
                  ))}
                {!clientSearching && clientResults.length === 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const digits = clientQuery.replace(/\D/g, '');
                      setCliIdent(digits.slice(0, 13));
                      setCliNombre(digits ? '' : clientQuery.trim());
                      setNewClientModal(true);
                    }}
                    className="w-full text-left px-3 py-2.5 text-primary font-semibold hover:bg-muted cursor-pointer"
                  >
                    + No encontrado. Registrar &ldquo;{clientQuery.trim()}&rdquo;
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Líneas */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2.5 min-h-[160px]">
        {cart.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground py-8">
            Toca un producto para agregarlo al pedido.
          </p>
        ) : (
          cart.map((item) => (
            <div
              key={item.producto.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-border p-2.5"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium truncate">{item.producto.nombre}</p>
                <p className="text-xs text-muted-foreground">
                  {formatearDinero(item.producto.precioCentavos)} c/u
                </p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => updateQty(item.producto.id, -1)}
                  className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-border hover:bg-muted cursor-pointer"
                  aria-label="Disminuir cantidad"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-7 text-center text-sm font-semibold">
                  {item.cantidad}
                </span>
                <button
                  type="button"
                  onClick={() => updateQty(item.producto.id, 1)}
                  className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-border hover:bg-muted cursor-pointer"
                  aria-label="Aumentar cantidad"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => updateQty(item.producto.id, -item.cantidad)}
                  className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-destructive hover:bg-destructive/10 cursor-pointer"
                  aria-label="Quitar producto"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Descuento y totales */}
      <div className="border-t border-border p-4 space-y-3 bg-muted/20">
        <div className="flex items-center gap-2">
          <select
            aria-label="Tipo de descuento"
            value={descTipo}
            onChange={(e) =>
              setDescTipo(e.target.value as 'ninguno' | 'porcentaje' | 'monto')
            }
            className="rounded-xl border border-input bg-background px-2.5 py-2 text-xs"
          >
            <option value="ninguno">Sin descuento</option>
            <option value="porcentaje">Descuento %</option>
            <option value="monto">Descuento $</option>
          </select>
          {descTipo !== 'ninguno' && (
            <input
              type="number"
              min="0"
              step={descTipo === 'porcentaje' ? '1' : '0.01'}
              value={descValor}
              onChange={(e) => setDescValor(e.target.value)}
              placeholder={descTipo === 'porcentaje' ? 'Ej. 10' : 'Ej. 0.50'}
              className="flex-1 rounded-xl border border-input bg-background px-3 py-2 text-xs"
            />
          )}
        </div>

        <div className="space-y-1 text-sm" aria-live="polite">
          <div className="flex justify-between text-muted-foreground">
            <span>Subtotal</span>
            <span>{formatearDinero(totales.subtotalCentavos)}</span>
          </div>
          {totales.descuentoCentavos > 0 && (
            <div className="flex justify-between text-emerald-700">
              <span>Descuento</span>
              <span>-{formatearDinero(totales.descuentoCentavos)}</span>
            </div>
          )}
          <div className="flex justify-between text-muted-foreground">
            <span>IVA ({(ivaBp / 100).toFixed(0)}%)</span>
            <span>{formatearDinero(totales.ivaCentavos)}</span>
          </div>
          <div className="flex justify-between text-lg font-bold pt-1 border-t border-border">
            <span>Total</span>
            <span className="text-primary">{formatearDinero(totales.totalCentavos)}</span>
          </div>
        </div>

        <button
          type="button"
          disabled={cart.length === 0 || cajaCerradaHoy}
          onClick={() => {
            setPayError(null);
            setMontoRecibidoUsd((totales.totalCentavos / 100).toFixed(2));
            setPayModalOpen(true);
          }}
          className="w-full min-h-[48px] rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground shadow-sm hover:opacity-90 disabled:opacity-40 transition cursor-pointer"
        >
          {cajaCerradaHoy
            ? 'Caja cerrada por hoy'
            : `Cobrar ${formatearDinero(totales.totalCentavos)}`}
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-4 pb-20 lg:pb-0">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Punto de Venta</h1>
          <p className="text-xs text-muted-foreground">
            Precios en vivo desde Turso · IVA vigente {(ivaBp / 100).toFixed(0)}%
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setBuilderOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-xs font-bold text-accent-foreground shadow-xs hover:opacity-90 cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Armar Helado
          </button>
          <button
            type="button"
            onClick={() => loadPosData()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-medium hover:bg-muted cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Actualizar
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Productos */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar producto..."
                className="w-full rounded-xl border border-input bg-card pl-10 pr-4 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setCatFilter('all')}
              className={`min-h-[40px] rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                catFilter === 'all'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-card border border-border hover:bg-muted'
              }`}
            >
              Todos
            </button>
            {categorias.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCatFilter(c.id)}
                className={`min-h-[40px] rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                  catFilter === c.id
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-card border border-border hover:bg-muted'
                }`}
              >
                {c.nombre}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-44 rounded-2xl bg-muted animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {filteredProducts.map((prod) => (
                <button
                  key={prod.id}
                  type="button"
                  disabled={!prod.disponible}
                  onClick={() => addToCart(prod)}
                  className={`text-left rounded-2xl border p-3 transition flex flex-col justify-between gap-2 ${
                    prod.disponible
                      ? 'bg-card border-border hover:border-primary hover:shadow-sm active:scale-[0.99] cursor-pointer'
                      : 'bg-muted/50 border-border opacity-55 cursor-not-allowed'
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={prod.imagenUrl || '/vibe/placeholder-helado.svg'}
                    alt={prod.nombre}
                    className="w-full h-28 object-cover rounded-xl bg-muted"
                  />
                  <div>
                    <p className="font-semibold text-sm leading-tight line-clamp-2">
                      {prod.nombre}
                    </p>
                    <div className="flex items-center justify-between mt-1.5">
                      <span className="font-bold text-primary text-sm">
                        {formatearDinero(prod.precioCentavos)}
                      </span>
                      {!prod.disponible && (
                        <span className="rounded-full bg-destructive/15 px-2 py-0.5 text-[10px] font-bold text-destructive">
                          Agotado
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Carrito desktop */}
        <div className="hidden lg:block lg:col-span-4 sticky top-6 max-h-[calc(100vh-3rem)]">
          {cartPanel}
        </div>
      </div>

      {/* Barra inferior móvil */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-card p-3 flex items-center justify-between gap-3 shadow-lg">
        <div>
          <p className="text-xs text-muted-foreground">
            {cart.reduce((a, b) => a + b.cantidad, 0)} producto(s)
          </p>
          <p className="text-lg font-bold text-primary">
            {formatearDinero(totales.totalCentavos)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setMobileCartOpen(true)}
          className="min-h-[44px] rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground"
        >
          Ver pedido / Cobrar
        </button>
      </div>

      {/* Drawer carrito móvil */}
      {mobileCartOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/50 flex flex-col justify-end">
          <div className="bg-background rounded-t-2xl max-h-[85vh] overflow-y-auto p-3">
            <div className="flex justify-end mb-2">
              <button
                type="button"
                onClick={() => setMobileCartOpen(false)}
                className="p-2 rounded-lg bg-muted"
                aria-label="Cerrar carrito"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {cartPanel}
          </div>
        </div>
      )}

      {/* Modal de Cobro / Resultado */}
      {payModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-card border border-border p-6 shadow-xl">
            {saleResult ? (
              <div className="text-center space-y-4">
                <CheckCircle2 className="h-14 w-14 text-emerald-600 mx-auto" />
                <div>
                  <h2 className="text-xl font-bold">¡Venta registrada!</h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    Factura{' '}
                    <span className="font-mono font-bold text-foreground">
                      {saleResult.factura.numero}
                    </span>
                  </p>
                </div>
                <div className="rounded-xl bg-muted p-4 space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span>Total cobrado</span>
                    <span className="font-bold">
                      {formatearDinero(saleResult.venta.totalCentavos)}
                    </span>
                  </div>
                  {saleResult.venta.formaPago === 'efectivo' && (
                    <div className="flex justify-between text-emerald-700 font-semibold">
                      <span>Vuelto</span>
                      <span>{formatearDinero(saleResult.vueltoCentavos)}</span>
                    </div>
                  )}
                </div>
                <div className="flex flex-col sm:flex-row gap-2 pt-2">
                  <Link
                    href={`/panel/facturas/${saleResult.factura.id}`}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-background px-4 py-3 text-sm font-semibold hover:bg-muted"
                  >
                    <Printer className="h-4 w-4" />
                    Ver / Imprimir ticket
                  </Link>
                  <button
                    type="button"
                    onClick={resetSale}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground hover:opacity-90 cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Nueva venta
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCheckout} className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold">Cobrar pedido</h2>
                  <span className="text-lg font-bold text-primary">
                    {formatearDinero(totales.totalCentavos)}
                  </span>
                </div>

                {/* Pestañas método de pago */}
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'efectivo', label: 'Efectivo', icon: Banknote },
                    { id: 'tarjeta', label: 'Tarjeta', icon: CreditCard },
                    { id: 'transferencia', label: 'Transfer.', icon: ArrowLeftRight },
                  ].map((m) => {
                    const Icon = m.icon;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setPayMethod(m.id as 'efectivo' | 'tarjeta' | 'transferencia');
                          setPayError(null);
                        }}
                        className={`min-h-[44px] flex flex-col items-center justify-center gap-1 rounded-xl border p-2 text-xs font-semibold transition cursor-pointer ${
                          payMethod === m.id
                            ? 'bg-primary text-primary-foreground border-primary'
                            : 'bg-background border-border hover:bg-muted'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        {m.label}
                      </button>
                    );
                  })}
                </div>

                {payMethod === 'efectivo' && (
                  <div className="space-y-3">
                    <div>
                      <label htmlFor="pos-monto-recibido" className="text-xs font-medium block mb-1">
                        Monto recibido (USD)
                      </label>
                      <input
                        id="pos-monto-recibido"
                        type="number"
                        step="0.01"
                        min="0"
                        required
                        value={montoRecibidoUsd}
                        onChange={(e) => setMontoRecibidoUsd(e.target.value)}
                        className="w-full rounded-xl border border-input bg-background px-3 py-2.5 text-base font-mono"
                      />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {[5, 10, 20].map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setMontoRecibidoUsd(val.toFixed(2))}
                          className="rounded-lg border border-border bg-muted px-3 py-1.5 text-xs font-semibold hover:bg-background cursor-pointer"
                        >
                          ${val}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() =>
                          setMontoRecibidoUsd((totales.totalCentavos / 100).toFixed(2))
                        }
                        className="rounded-lg border border-border bg-muted px-3 py-1.5 text-xs font-semibold hover:bg-background cursor-pointer"
                      >
                        Exacto
                      </button>
                    </div>
                    <div className="rounded-xl bg-muted p-3 flex justify-between text-sm">
                      <span>Vuelto a entregar:</span>
                      <span className="font-bold text-emerald-700">
                        {formatearDinero(vueltoPreview)}
                      </span>
                    </div>
                  </div>
                )}

                {payMethod === 'tarjeta' && (
                  <div className="space-y-3">
                    <div>
                      <label htmlFor="pos-tarjeta-4" className="text-xs font-medium block mb-1">
                        Últimos 4 dígitos de la tarjeta
                      </label>
                      <input
                        id="pos-tarjeta-4"
                        type="text"
                        inputMode="numeric"
                        maxLength={4}
                        pattern="\d{4}"
                        required
                        value={tarjetaUltimos4}
                        onChange={(e) =>
                          setTarjetaUltimos4(e.target.value.replace(/\D/g, '').slice(0, 4))
                        }
                        placeholder="Ej. 4242"
                        className="w-full rounded-xl border border-input bg-background px-3 py-2.5 text-base font-mono tracking-widest"
                      />
                    </div>
                  </div>
                )}

                {payMethod === 'transferencia' && (
                  <div className="space-y-2">
                    <label htmlFor="pos-referencia" className="text-xs font-medium block">
                      Número de referencia (6–20 caracteres alfanuméricos)
                    </label>
                    <input
                      id="pos-referencia"
                      type="text"
                      required
                      minLength={6}
                      maxLength={20}
                      value={referencia}
                      onChange={(e) => setReferencia(e.target.value)}
                      placeholder="Ej. TRF202600123"
                      className="w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm font-mono"
                    />
                  </div>
                )}

                {payError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-xs text-destructive font-medium"
                  >
                    {payError}
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    disabled={processing}
                    onClick={() => setPayModalOpen(false)}
                    className="rounded-xl border border-border px-4 py-2.5 text-sm cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={processing}
                    className="min-h-[44px] rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground hover:opacity-90 disabled:opacity-50 cursor-pointer"
                  >
                    {processing ? 'Procesando...' : 'Confirmar cobro'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Constructor de helado paso a paso */}
      <IceCreamBuilderModal
        open={builderOpen}
        onClose={() => setBuilderOpen(false)}
        productos={productos}
        ivaBp={ivaBp}
        onAddItems={(items) => {
          for (const item of items) {
            for (let i = 0; i < item.cantidad; i++) {
              addToCart(item.producto);
            }
          }
          toast.success('Helado personalizado agregado al pedido.');
        }}
      />

      {/* Modal Nuevo Cliente (datos completos de facturación) */}
      {newClientModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-card border border-border p-6 shadow-xl">
            <h2 className="text-lg font-bold mb-4">Datos del Cliente para Factura</h2>
            <form onSubmit={handleCreateCliente} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="cli-tipo" className="text-xs font-medium block mb-1">
                    Tipo *
                  </label>
                  <select
                    id="cli-tipo"
                    value={cliTipo}
                    onChange={(e) => setCliTipo(e.target.value as 'cedula' | 'ruc')}
                    className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                  >
                    <option value="cedula">Cédula</option>
                    <option value="ruc">RUC</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="cli-ident" className="text-xs font-medium block mb-1">
                    Identificación *
                  </label>
                  <input
                    id="cli-ident"
                    required
                    placeholder="10 o 13 dígitos"
                    value={cliIdent}
                    onChange={(e) => {
                      void lookupClientByIdent(e.target.value);
                    }}
                    className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm font-mono"
                  />
                </div>
              </div>
              {searchingClient && (
                <p className="text-xs text-muted-foreground">
                  Buscando cliente en facturas anteriores...
                </p>
              )}
              {matchedClient && (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-800 font-medium">
                  ✓ Cliente encontrado: datos cargados automáticamente de su compra anterior.
                </div>
              )}
              <div>
                <label htmlFor="cli-nombre" className="text-xs font-medium block mb-1">
                  Nombre o Razón Social *
                </label>
                <input
                  id="cli-nombre"
                  required
                  value={cliNombre}
                  onChange={(e) => setCliNombre(e.target.value)}
                  placeholder="Ej. María Fernanda Andrade"
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="cli-email" className="text-xs font-medium block mb-1">
                    Correo electrónico
                  </label>
                  <input
                    id="cli-email"
                    type="email"
                    value={cliEmail}
                    onChange={(e) => setCliEmail(e.target.value)}
                    placeholder="cliente@correo.com"
                    className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="cli-telefono" className="text-xs font-medium block mb-1">
                    Teléfono
                  </label>
                  <input
                    id="cli-telefono"
                    value={cliTelefono}
                    onChange={(e) => setCliTelefono(e.target.value)}
                    placeholder="0991234567"
                    className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="cli-direccion" className="text-xs font-medium block mb-1">
                  Dirección
                </label>
                <input
                  id="cli-direccion"
                  value={cliDireccion}
                  onChange={(e) => setCliDireccion(e.target.value)}
                  placeholder="Ej. Av. Mariano Acosta, Ibarra"
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setNewClientModal(false)}
                  className="rounded-xl border border-border px-4 py-2 text-sm cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground cursor-pointer"
                >
                  {matchedClient ? 'Usar este cliente' : 'Guardar cliente'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
