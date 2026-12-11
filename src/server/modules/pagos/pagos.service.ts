import { z } from 'zod';
import { AppError } from '@/server/lib/errors';

export const pagoInputSchema = z.discriminatedUnion('metodo', [
  z.object({
    metodo: z.literal('efectivo'),
    montoRecibidoCentavos: z.number().int().min(0),
  }),
  z.object({
    metodo: z.literal('tarjeta'),
    tarjetaUltimos4: z
      .string()
      .trim()
      .regex(/^\d{4}$/, 'Ingresa exactamente los últimos 4 dígitos de la tarjeta.'),
  }),
  z.object({
    metodo: z.literal('transferencia'),
    referencia: z
      .string()
      .trim()
      .regex(
        /^[a-zA-Z0-9-]{6,20}$/,
        'La referencia debe tener entre 6 y 20 caracteres alfanuméricos.',
      ),
  }),
]);

export type PagoInput = z.infer<typeof pagoInputSchema>;

export interface ResultadoSimulacionPago {
  aprobado: boolean;
  motivoRechazo: string | null;
  montoRecibidoCentavos: number | null;
  vueltoCentavos: number | null;
  tarjetaUltimos4: string | null;
  referencia: string | null;
}

export function simularPago(
  pago: PagoInput,
  totalCentavos: number,
): ResultadoSimulacionPago {
  if (pago.metodo === 'efectivo') {
    if (pago.montoRecibidoCentavos < totalCentavos) {
      return {
        aprobado: false,
        motivoRechazo: 'Monto insuficiente',
        montoRecibidoCentavos: pago.montoRecibidoCentavos,
        vueltoCentavos: 0,
        tarjetaUltimos4: null,
        referencia: null,
      };
    }
    return {
      aprobado: true,
      motivoRechazo: null,
      montoRecibidoCentavos: pago.montoRecibidoCentavos,
      vueltoCentavos: pago.montoRecibidoCentavos - totalCentavos,
      tarjetaUltimos4: null,
      referencia: null,
    };
  }

  if (pago.metodo === 'tarjeta') {
    if (pago.tarjetaUltimos4 === '0000') {
      return {
        aprobado: false,
        motivoRechazo: 'Fondos insuficientes (simulado)',
        montoRecibidoCentavos: null,
        vueltoCentavos: null,
        tarjetaUltimos4: pago.tarjetaUltimos4,
        referencia: null,
      };
    }
    if (pago.tarjetaUltimos4 === '1111') {
      return {
        aprobado: false,
        motivoRechazo: 'Tarjeta bloqueada (simulado)',
        montoRecibidoCentavos: null,
        vueltoCentavos: null,
        tarjetaUltimos4: pago.tarjetaUltimos4,
        referencia: null,
      };
    }
    return {
      aprobado: true,
      motivoRechazo: null,
      montoRecibidoCentavos: null,
      vueltoCentavos: null,
      tarjetaUltimos4: pago.tarjetaUltimos4,
      referencia: null,
    };
  }

  if (pago.metodo === 'transferencia') {
    if (!/^[a-zA-Z0-9-]{6,20}$/.test(pago.referencia)) {
      throw new AppError(
        400,
        'INVALID_REFERENCE',
        'La referencia debe tener entre 6 y 20 caracteres alfanuméricos.',
      );
    }
    return {
      aprobado: true,
      motivoRechazo: null,
      montoRecibidoCentavos: null,
      vueltoCentavos: null,
      tarjetaUltimos4: null,
      referencia: pago.referencia,
    };
  }

  throw new AppError(400, 'INVALID_PAYMENT_METHOD', 'Método de pago no soportado.');
}
