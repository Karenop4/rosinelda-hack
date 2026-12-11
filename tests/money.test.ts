import { describe, expect, it } from 'vitest';
import {
  calcularTotales,
  formatearDinero,
  precioConIvaCentavos,
  redondearBp,
} from '../src/lib/money';

describe('money.ts — cálculo en centavos enteros', () => {
  it('calcula correctamente sin descuento y con IVA 15%', () => {
    // 2 productos de $2.50 (250c) + 1 de $1.00 (100c) = $6.00 (600c)
    // IVA 15% de 600c = 90c -> Total = 690c ($6.90)
    const res = calcularTotales(
      [
        { precioUnitarioCentavos: 250, cantidad: 2 },
        { precioUnitarioCentavos: 100, cantidad: 1 },
      ],
      { tipo: 'ninguno' },
      1500,
    );

    expect(res.subtotalCentavos).toBe(600);
    expect(res.descuentoCentavos).toBe(0);
    expect(res.baseImponibleCentavos).toBe(600);
    expect(res.ivaCentavos).toBe(90);
    expect(res.totalCentavos).toBe(690);
  });

  it('aplica descuento porcentual con redondeo mitad hacia arriba', () => {
    // Subtotal = 333c, descuento 10% (1000 bp) -> 333 * 1000 = 333000 -> redondearBp = 33c
    // Base = 300c, IVA 15% (1500 bp) = 45c -> Total = 345c
    const res = calcularTotales(
      [{ precioUnitarioCentavos: 111, cantidad: 3 }],
      { tipo: 'porcentaje', valorBp: 1000 },
      1500,
    );

    expect(res.subtotalCentavos).toBe(333);
    expect(res.descuentoCentavos).toBe(33);
    expect(res.baseImponibleCentavos).toBe(300);
    expect(res.ivaCentavos).toBe(45);
    expect(res.totalCentavos).toBe(345);
  });

  it('redondea mitad hacia arriba exactamente en .5 centavos', () => {
    // 10 * 1500 = 15000 -> (15000 + 5000) / 10000 = 2
    expect(redondearBp(15000)).toBe(2);
    // 10 * 1499 = 14990 -> (14990 + 5000) / 10000 = 1
    expect(redondearBp(14990)).toBe(1);
  });

  it('limita el descuento por monto al subtotal (nunca base negativa)', () => {
    const res = calcularTotales(
      [{ precioUnitarioCentavos: 200, cantidad: 1 }],
      { tipo: 'monto', valorCentavos: 500 },
      1500,
    );

    expect(res.subtotalCentavos).toBe(200);
    expect(res.descuentoCentavos).toBe(200);
    expect(res.baseImponibleCentavos).toBe(0);
    expect(res.ivaCentavos).toBe(0);
    expect(res.totalCentavos).toBe(0);
  });

  it('calcula correctamente con IVA 0%', () => {
    const res = calcularTotales(
      [{ precioUnitarioCentavos: 350, cantidad: 2 }],
      null,
      0,
    );

    expect(res.subtotalCentavos).toBe(700);
    expect(res.ivaCentavos).toBe(0);
    expect(res.totalCentavos).toBe(700);
  });

  it('calcula correctamente con IVA configurado a otro valor (12%)', () => {
    // 3 productos de $1.75 (175c) = 525c
    // IVA 12% (1200 bp): 525 * 1200 = 630000 -> 63c
    // Total = 588c ($5.88)
    const res = calcularTotales(
      [{ precioUnitarioCentavos: 175, cantidad: 3 }],
      undefined,
      1200,
    );

    expect(res.subtotalCentavos).toBe(525);
    expect(res.ivaPorcentajeBp).toBe(1200);
    expect(res.ivaCentavos).toBe(63);
    expect(res.totalCentavos).toBe(588);
  });

  it('caso verificado a mano al centavo con múltiples líneas y descuento', () => {
    // Copa Rosinelda $3.50 x 2 = 700c
    // Waffle $2.75 x 1 = 275c
    // Latte frío $2.25 x 1 = 225c
    // Subtotal = 1200c ($12.00)
    // Descuento 5% (500 bp) = 60c ($0.60)
    // Base = 1140c ($11.40)
    // IVA 15% (1500 bp): 1140 * 1500 = 1710000 -> 171c ($1.71)
    // Total = 1311c ($13.11)
    const res = calcularTotales(
      [
        { precioUnitarioCentavos: 350, cantidad: 2 },
        { precioUnitarioCentavos: 275, cantidad: 1 },
        { precioUnitarioCentavos: 225, cantidad: 1 },
      ],
      { tipo: 'porcentaje', valorBp: 500 },
      1500,
    );

    expect(res.subtotalCentavos).toBe(1200);
    expect(res.descuentoCentavos).toBe(60);
    expect(res.baseImponibleCentavos).toBe(1140);
    expect(res.ivaCentavos).toBe(171);
    expect(res.totalCentavos).toBe(1311);
    expect(formatearDinero(res.totalCentavos)).toBe('$13.11');
  });

  it('calcula precioConIvaCentavos correctamente', () => {
    expect(precioConIvaCentavos(100, 1500)).toBe(115);
    expect(precioConIvaCentavos(350, 1500)).toBe(403); // 350 * 1500 = 525000 -> 53c
  });
});
