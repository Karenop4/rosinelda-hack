import { redondearBp } from '@/lib/money';

/**
 * Generador de Clave de Acceso (49 dígitos, Módulo 11) y XML v2.1.0 formato SRI Ecuador.
 * Modo Beta / Simulado (Ambiente 1 - Pruebas): NO realiza llamadas externas al SRI.
 */

function calcularDigitoVerificadorModulo11(clave48: string): string {
  const factores = [2, 3, 4, 5, 6, 7];
  let suma = 0;
  let factorIdx = 0;

  for (let i = clave48.length - 1; i >= 0; i--) {
    suma += Number(clave48[i]) * factores[factorIdx];
    factorIdx = (factorIdx + 1) % factores.length;
  }

  const mod = 11 - (suma % 11);
  if (mod === 11) return '0';
  if (mod === 10) return '1';
  return String(mod);
}

export function generarClaveAccesoSri(params: {
  fechaIso: string;
  ruc: string;
  numeroFactura: string; // 001-001-000000001
  ambiente?: '1' | '2';
}): string {
  const d = new Date(params.fechaIso);
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = String(d.getUTCFullYear());
  const fecha = `${dd}${mm}${yyyy}`; // 8

  const tipoComprobante = '01'; // 2 (Factura)
  const ruc = params.ruc.replace(/\D/g, '').padEnd(13, '0').slice(0, 13); // 13
  const ambiente = params.ambiente ?? '1'; // 1 (Pruebas)

  const parts = params.numeroFactura.split('-');
  const estab = (parts[0] ?? '001').padStart(3, '0').slice(0, 3);
  const ptoEmi = (parts[1] ?? '001').padStart(3, '0').slice(0, 3);
  const secuencial = (parts[2] ?? '000000001').padStart(9, '0').slice(0, 9);

  const codigoNumerico = secuencial.slice(-8).padStart(8, '0'); // 8
  const tipoEmision = '1'; // 1 (Normal)

  const base48 = `${fecha}${tipoComprobante}${ruc}${ambiente}${estab}${ptoEmi}${secuencial}${codigoNumerico}${tipoEmision}`;
  const dv = calcularDigitoVerificadorModulo11(base48);
  return `${base48}${dv}`;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function generarXmlFacturaSri(params: {
  claveAcceso: string;
  local: { nombre: string; ruc: string; direccion: string };
  factura: {
    numero: string;
    createdAt: string;
    subtotalCentavos: number;
    descuentoCentavos: number;
    baseImponibleCentavos: number;
    ivaPorcentajeBp: number;
    ivaCentavos: number;
    totalCentavos: number;
    formaPago: string;
  };
  cliente: {
    tipoIdentificacion: string;
    identificacion: string;
    nombre: string;
  };
  lineas: Array<{
    productoId: number;
    nombreProducto: string;
    cantidad: number;
    precioUnitarioCentavos: number;
    totalLineaCentavos: number;
  }>;
}): string {
  const { claveAcceso, local, factura, cliente, lineas } = params;
  const [estab = '001', ptoEmi = '001', secuencial = '000000001'] =
    factura.numero.split('-');

  const d = new Date(factura.createdAt);
  const fechaEmision = `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}`;

  const tipoIdComprador =
    cliente.tipoIdentificacion === 'ruc'
      ? '04'
      : cliente.tipoIdentificacion === 'cedula'
        ? '05'
        : '07';

  const formaPagoSri =
    factura.formaPago === 'efectivo'
      ? '01'
      : factura.formaPago === 'tarjeta'
        ? '19'
        : '20';

  const ivaPct = (factura.ivaPorcentajeBp / 100).toFixed(2);
  const codigoPorcentajeIva = factura.ivaPorcentajeBp === 0 ? '0' : '4'; // 4 = 15%

  const detallesXml = lineas
    .map(
      (l) => `    <detalle>
      <codigoPrincipal>PROD-${l.productoId}</codigoPrincipal>
      <descripcion>${escapeXml(l.nombreProducto)}</descripcion>
      <cantidad>${l.cantidad.toFixed(2)}</cantidad>
      <precioUnitario>${(l.precioUnitarioCentavos / 100).toFixed(2)}</precioUnitario>
      <descuento>0.00</descuento>
      <precioTotalSinImpuesto>${(l.totalLineaCentavos / 100).toFixed(2)}</precioTotalSinImpuesto>
      <impuestos>
        <impuesto>
          <codigo>2</codigo>
          <codigoPorcentaje>${codigoPorcentajeIva}</codigoPorcentaje>
          <tarifa>${ivaPct}</tarifa>
          <baseImponible>${(l.totalLineaCentavos / 100).toFixed(2)}</baseImponible>
          <valor>${(redondearBp(l.totalLineaCentavos * factura.ivaPorcentajeBp) / 100).toFixed(2)}</valor>
        </impuesto>
      </impuestos>
    </detalle>`,
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<factura id="comprobante" version="2.1.0">
  <infoTributaria>
    <ambiente>1</ambiente>
    <tipoEmision>1</tipoEmision>
    <razonSocial>${escapeXml(local.nombre)}</razonSocial>
    <nombreComercial>${escapeXml(local.nombre)}</nombreComercial>
    <ruc>${escapeXml(local.ruc)}</ruc>
    <claveAcceso>${claveAcceso}</claveAcceso>
    <codDoc>01</codDoc>
    <estab>${estab}</estab>
    <ptoEmi>${ptoEmi}</ptoEmi>
    <secuencial>${secuencial}</secuencial>
    <dirMatriz>${escapeXml(local.direccion)}</dirMatriz>
  </infoTributaria>
  <infoFactura>
    <fechaEmision>${fechaEmision}</fechaEmision>
    <dirEstablecimiento>${escapeXml(local.direccion)}</dirEstablecimiento>
    <obligadoContabilidad>NO</obligadoContabilidad>
    <tipoIdentificacionComprador>${tipoIdComprador}</tipoIdentificacionComprador>
    <razonSocialComprador>${escapeXml(cliente.nombre)}</razonSocialComprador>
    <identificacionComprador>${escapeXml(cliente.identificacion)}</identificacionComprador>
    <totalSinImpuestos>${(factura.baseImponibleCentavos / 100).toFixed(2)}</totalSinImpuestos>
    <totalDescuento>${(factura.descuentoCentavos / 100).toFixed(2)}</totalDescuento>
    <totalConImpuestos>
      <totalImpuesto>
        <codigo>2</codigo>
        <codigoPorcentaje>${codigoPorcentajeIva}</codigoPorcentaje>
        <baseImponible>${(factura.baseImponibleCentavos / 100).toFixed(2)}</baseImponible>
        <valor>${(factura.ivaCentavos / 100).toFixed(2)}</valor>
      </totalImpuesto>
    </totalConImpuestos>
    <propina>0.00</propina>
    <importeTotal>${(factura.totalCentavos / 100).toFixed(2)}</importeTotal>
    <moneda>DOLAR</moneda>
    <pagos>
      <pago>
        <formaPago>${formaPagoSri}</formaPago>
        <total>${(factura.totalCentavos / 100).toFixed(2)}</total>
      </pago>
    </pagos>
  </infoFactura>
  <detalles>
${detallesXml}
  </detalles>
  <infoAdicional>
    <campoAdicional nombre="Modo">BETA SRI SIMULADO - SIN VALIDEZ TRIBUTARIA</campoAdicional>
  </infoAdicional>
</factura>`;
}
