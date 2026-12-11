export interface LineaCalculo {
  precioUnitarioCentavos: number;
  cantidad: number;
}

export type DescuentoInput =
  | { tipo: 'ninguno' }
  | { tipo: 'porcentaje'; valorBp: number } // 1000 = 10%
  | { tipo: 'monto'; valorCentavos: number };

export interface ResultadoTotales {
  lineas: Array<{
    precioUnitarioCentavos: number;
    cantidad: number;
    totalLineaCentavos: number;
  }>;
  subtotalCentavos: number;
  descuentoCentavos: number;
  baseImponibleCentavos: number;
  ivaPorcentajeBp: number;
  ivaCentavos: number;
  totalCentavos: number;
}

/**
 * Redondeo mitad hacia arriba sobre enteros con divisor 10000 (puntos básicos).
 * Nunca utiliza floats intermedios.
 */
export function redondearBp(numerador: number): number {
  if (numerador <= 0) return 0;
  return Math.floor((numerador + 5000) / 10000);
}

/**
 * Calcula subtotal, descuento, base imponible, IVA (una sola vez sobre la base) y total en centavos enteros.
 */
export function calcularTotales(
  lineas: LineaCalculo[],
  descuento: DescuentoInput | null | undefined,
  ivaBp: number,
): ResultadoTotales {
  const lineasCalculadas = lineas.map((l) => {
    const precio = Math.max(0, Math.trunc(l.precioUnitarioCentavos));
    const cant = Math.max(0, Math.trunc(l.cantidad));
    return {
      precioUnitarioCentavos: precio,
      cantidad: cant,
      totalLineaCentavos: precio * cant,
    };
  });

  const subtotalCentavos = lineasCalculadas.reduce(
    (acc, item) => acc + item.totalLineaCentavos,
    0,
  );

  let descuentoCentavos = 0;
  if (descuento && descuento.tipo === 'porcentaje') {
    const bp = Math.min(10000, Math.max(0, Math.trunc(descuento.valorBp)));
    descuentoCentavos = redondearBp(subtotalCentavos * bp);
  } else if (descuento && descuento.tipo === 'monto') {
    const monto = Math.max(0, Math.trunc(descuento.valorCentavos));
    descuentoCentavos = Math.min(monto, subtotalCentavos);
  }

  const baseImponibleCentavos = subtotalCentavos - descuentoCentavos;
  const ivaPorcentajeBp = Math.max(0, Math.trunc(ivaBp));
  const ivaCentavos = redondearBp(baseImponibleCentavos * ivaPorcentajeBp);
  const totalCentavos = baseImponibleCentavos + ivaCentavos;

  return {
    lineas: lineasCalculadas,
    subtotalCentavos,
    descuentoCentavos,
    baseImponibleCentavos,
    ivaPorcentajeBp,
    ivaCentavos,
    totalCentavos,
  };
}

export function precioConIvaCentavos(precioSinIvaCentavos: number, ivaBp: number): number {
  const precio = Math.max(0, Math.trunc(precioSinIvaCentavos));
  return precio + redondearBp(precio * Math.max(0, Math.trunc(ivaBp)));
}

export function formatearDinero(centavos: number): string {
  const negativo = centavos < 0;
  const abs = Math.abs(Math.trunc(centavos));
  const dolares = Math.floor(abs / 100);
  const cents = String(abs % 100).padStart(2, '0');
  return `${negativo ? '-' : ''}$${dolares}.${cents}`;
}
