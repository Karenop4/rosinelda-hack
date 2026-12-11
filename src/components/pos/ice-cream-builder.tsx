'use client';

import { useState, useMemo } from 'react';
import { Sparkles, Check, Plus, Minus, X, ArrowRight, ArrowLeft } from 'lucide-react';
import { calcularTotales, formatearDinero } from '@/lib/money';

export interface BuilderProduct {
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

export function IceCreamBuilderModal({
  open,
  onClose,
  productos,
  ivaBp,
  onAddItems,
}: {
  open: boolean;
  onClose: () => void;
  productos: BuilderProduct[];
  ivaBp: number;
  onAddItems: (items: Array<{ producto: BuilderProduct; cantidad: number }>) => void;
}) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedBase, setSelectedBase] = useState<BuilderProduct | null>(null);
  const [saboresMap, setSaboresMap] = useState<Record<number, number>>({});
  const [toppingsMap, setToppingsMap] = useState<Record<number, number>>({});

  const bases = useMemo(
    () =>
      productos.filter(
        (p) =>
          p.disponible &&
          (p.categoriaTipo === 'cono' ||
            p.categoriaTipo === 'copa' ||
            /cono|copa/i.test(p.categoriaNombre)),
      ),
    [productos],
  );

  const sabores = useMemo(
    () =>
      productos.filter(
        (p) =>
          p.disponible &&
          (p.categoriaTipo === 'sabor' || /sabor/i.test(p.categoriaNombre)),
      ),
    [productos],
  );

  const toppings = useMemo(
    () =>
      productos.filter(
        (p) =>
          p.disponible &&
          (p.categoriaTipo === 'topping' || /topping/i.test(p.categoriaNombre)),
      ),
    [productos],
  );

  const selectedItems = useMemo(() => {
    const list: Array<{ producto: BuilderProduct; cantidad: number }> = [];
    if (selectedBase) list.push({ producto: selectedBase, cantidad: 1 });
    for (const [idStr, qty] of Object.entries(saboresMap)) {
      if (qty > 0) {
        const p = sabores.find((s) => s.id === Number(idStr));
        if (p) list.push({ producto: p, cantidad: qty });
      }
    }
    for (const [idStr, qty] of Object.entries(toppingsMap)) {
      if (qty > 0) {
        const p = toppings.find((t) => t.id === Number(idStr));
        if (p) list.push({ producto: p, cantidad: qty });
      }
    }
    return list;
  }, [selectedBase, saboresMap, toppingsMap, sabores, toppings]);

  const totales = useMemo(
    () =>
      calcularTotales(
        selectedItems.map((i) => ({
          precioUnitarioCentavos: i.producto.precioCentavos,
          cantidad: i.cantidad,
        })),
        { tipo: 'ninguno' },
        ivaBp,
      ),
    [selectedItems, ivaBp],
  );

  if (!open) return null;

  function resetAndClose() {
    setStep(1);
    setSelectedBase(null);
    setSaboresMap({});
    setToppingsMap({});
    onClose();
  }

  function handleConfirm() {
    if (selectedItems.length === 0) return;
    onAddItems(selectedItems);
    resetAndClose();
  }

  const totalSabores = Object.values(saboresMap).reduce((a, b) => a + b, 0);

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-2xl bg-card border border-border p-6 shadow-xl my-8 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              Constructor de Helado paso a paso
            </h2>
            <p className="text-xs text-muted-foreground">
              Paso {step} de 3 ·{' '}
              {step === 1
                ? 'Elige cono o copa'
                : step === 2
                  ? 'Elige tus sabores favoritos'
                  : 'Agrega toppings (opcional)'}
            </p>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            className="p-2 rounded-lg hover:bg-muted cursor-pointer"
            aria-label="Cerrar constructor"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Barra de pasos */}
        <div className="grid grid-cols-3 gap-2 text-xs font-semibold">
          {[
            { n: 1, label: '1. Cono / Copa' },
            { n: 2, label: '2. Sabores' },
            { n: 3, label: '3. Toppings' },
          ].map((s) => (
            <button
              key={s.n}
              type="button"
              onClick={() => setStep(s.n as 1 | 2 | 3)}
              className={`rounded-xl py-2 px-3 text-center transition cursor-pointer ${
                step === s.n
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:text-foreground'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* Contenido del paso */}
        <div className="max-h-[45vh] overflow-y-auto pr-1">
          {step === 1 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {bases.map((b) => {
                const active = selectedBase?.id === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setSelectedBase(b)}
                    className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                      active
                        ? 'border-primary bg-primary/10 ring-2 ring-primary/30'
                        : 'border-border hover:border-primary/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1">
                      <p className="font-semibold text-sm">{b.nombre}</p>
                      {active && <Check className="h-4 w-4 text-primary shrink-0" />}
                    </div>
                    <p className="text-xs font-bold text-primary mt-1">
                      {formatearDinero(b.precioCentavos)}
                    </p>
                  </button>
                );
              })}
            </div>
          )}

          {step === 2 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {sabores.map((s) => {
                const qty = saboresMap[s.id] ?? 0;
                return (
                  <div
                    key={s.id}
                    className="flex items-center justify-between rounded-xl border border-border p-3"
                  >
                    <div>
                      <p className="font-semibold text-sm">{s.nombre}</p>
                      <p className="text-xs text-primary font-bold">
                        {formatearDinero(s.precioCentavos)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setSaboresMap((prev) => ({
                            ...prev,
                            [s.id]: Math.max(0, (prev[s.id] ?? 0) - 1),
                          }))
                        }
                        className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-border hover:bg-muted cursor-pointer"
                        aria-label={`Quitar ${s.nombre}`}
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-6 text-center text-sm font-bold">{qty}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setSaboresMap((prev) => ({
                            ...prev,
                            [s.id]: (prev[s.id] ?? 0) + 1,
                          }))
                        }
                        className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-border hover:bg-muted cursor-pointer"
                        aria-label={`Agregar ${s.nombre}`}
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {step === 3 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {toppings.map((t) => {
                const qty = toppingsMap[t.id] ?? 0;
                return (
                  <div
                    key={t.id}
                    className="flex items-center justify-between rounded-xl border border-border p-3"
                  >
                    <div>
                      <p className="font-semibold text-sm">{t.nombre}</p>
                      <p className="text-xs text-primary font-bold">
                        {formatearDinero(t.precioCentavos)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setToppingsMap((prev) => ({
                            ...prev,
                            [t.id]: Math.max(0, (prev[t.id] ?? 0) - 1),
                          }))
                        }
                        className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-border hover:bg-muted cursor-pointer"
                        aria-label={`Quitar ${t.nombre}`}
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-6 text-center text-sm font-bold">{qty}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setToppingsMap((prev) => ({
                            ...prev,
                            [t.id]: (prev[t.id] ?? 0) + 1,
                          }))
                        }
                        className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-border hover:bg-muted cursor-pointer"
                        aria-label={`Agregar ${t.nombre}`}
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Resumen en vivo y botones */}
        <div className="border-t border-border pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div aria-live="polite">
            <p className="text-xs text-muted-foreground">
              {selectedItems.length} ítem(s) · Total con IVA ({(ivaBp / 100).toFixed(0)}%)
            </p>
            <p className="text-xl font-extrabold text-primary">
              {formatearDinero(totales.totalCentavos)}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {step > 1 && (
              <button
                type="button"
                onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3)}
                className="inline-flex items-center gap-1 rounded-xl border border-border px-4 py-2.5 text-sm font-medium hover:bg-muted cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                Atrás
              </button>
            )}
            {step < 3 ? (
              <button
                type="button"
                disabled={step === 1 ? !selectedBase : totalSabores === 0}
                onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3)}
                className="inline-flex items-center gap-1 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground hover:opacity-90 disabled:opacity-40 cursor-pointer"
              >
                Siguiente
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={selectedItems.length === 0}
                onClick={handleConfirm}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground hover:opacity-90 disabled:opacity-40 cursor-pointer"
              >
                <Check className="h-4 w-4" />
                Agregar al pedido
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
