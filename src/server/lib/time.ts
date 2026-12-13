const GUAYAQUIL_OFFSET_HOURS = -5;
const OFFSET_MS = GUAYAQUIL_OFFSET_HOURS * 60 * 60 * 1000;

/**
 * Devuelve el rango [inicioUtcIso, finUtcIso) correspondiente al día actual
 * en zona horaria America/Guayaquil (UTC-5, sin horario de verano).
 */
export function getGuayaquilDayRangeUtc(referenceDate: Date = new Date()): {
  startUtc: string;
  endUtc: string;
  startSql: string;
  endSql: string;
  dateLabel: string;
} {
  const shifted = new Date(referenceDate.getTime() + OFFSET_MS);
  const year = shifted.getUTCFullYear();
  const month = shifted.getUTCMonth();
  const day = shifted.getUTCDate();

  const startLocalAsUtcMs = Date.UTC(year, month, day, 0, 0, 0, 0);
  const endLocalAsUtcMs = Date.UTC(year, month, day + 1, 0, 0, 0, 0);

  const startUtc = new Date(startLocalAsUtcMs - OFFSET_MS).toISOString();
  const endUtc = new Date(endLocalAsUtcMs - OFFSET_MS).toISOString();
  const startSql = startUtc.replace('T', ' ').slice(0, 19);
  const endSql = endUtc.replace('T', ' ').slice(0, 19);

  const mm = String(month + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');

  return {
    startUtc,
    endUtc,
    startSql,
    endSql,
    dateLabel: `${year}-${mm}-${dd}`,
  };
}

export type DashboardPeriodo = 'dia' | 'mes' | 'anio';

/**
 * Devuelve el rango [startSql, endSql) en UTC (formato SQLite YYYY-MM-DD HH:MM:SS)
 * para un periodo 'dia', 'mes' o 'anio' en zona horaria America/Guayaquil (UTC-5).
 */
export function getGuayaquilPeriodRangeUtc(
  periodo: DashboardPeriodo = 'dia',
  fechaIso?: string | null,
): {
  startSql: string;
  endSql: string;
  label: string;
  todayLabel: string;
} {
  const today = getGuayaquilDayRangeUtc();
  let year: number;
  let month: number; // 0-indexed
  let day: number;

  if (fechaIso && /^\d{4}-\d{2}-\d{2}$/.test(fechaIso)) {
    const [y, m, d] = fechaIso.split('-').map(Number);
    year = y;
    month = m - 1;
    day = d;
  } else {
    const [y, m, d] = today.dateLabel.split('-').map(Number);
    year = y;
    month = m - 1;
    day = d;
  }

  let startLocalMs: number;
  let endLocalMs: number;
  let label: string;

  if (periodo === 'mes') {
    startLocalMs = Date.UTC(year, month, 1, 0, 0, 0, 0);
    endLocalMs = Date.UTC(year, month + 1, 1, 0, 0, 0, 0);
    label = `${year}-${String(month + 1).padStart(2, '0')}`;
  } else if (periodo === 'anio') {
    startLocalMs = Date.UTC(year, 0, 1, 0, 0, 0, 0);
    endLocalMs = Date.UTC(year + 1, 0, 1, 0, 0, 0, 0);
    label = `${year}`;
  } else {
    startLocalMs = Date.UTC(year, month, day, 0, 0, 0, 0);
    endLocalMs = Date.UTC(year, month, day + 1, 0, 0, 0, 0);
    label = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }

  const startSql = new Date(startLocalMs - OFFSET_MS)
    .toISOString()
    .replace('T', ' ')
    .slice(0, 19);
  const endSql = new Date(endLocalMs - OFFSET_MS)
    .toISOString()
    .replace('T', ' ')
    .slice(0, 19);

  return {
    startSql,
    endSql,
    label,
    todayLabel: today.dateLabel,
  };
}

export type DashboardRango = 'hoy' | '7d' | 'mes';

/**
 * Devuelve el rango [startUtc, endUtc) en UTC para 'hoy', '7d' o 'mes'
 * calculado en zona horaria America/Guayaquil (UTC-5).
 */
export function getGuayaquilRangeUtc(
  rango: DashboardRango,
  referenceDate: Date = new Date(),
): { startUtc: string; endUtc: string; label: string } {
  const shifted = new Date(referenceDate.getTime() + OFFSET_MS);
  const year = shifted.getUTCFullYear();
  const month = shifted.getUTCMonth();
  const day = shifted.getUTCDate();

  const endLocalAsUtcMs = Date.UTC(year, month, day + 1, 0, 0, 0, 0);
  let startLocalAsUtcMs: number;

  if (rango === '7d') {
    startLocalAsUtcMs = Date.UTC(year, month, day - 6, 0, 0, 0, 0);
  } else if (rango === 'mes') {
    startLocalAsUtcMs = Date.UTC(year, month, 1, 0, 0, 0, 0);
  } else {
    startLocalAsUtcMs = Date.UTC(year, month, day, 0, 0, 0, 0);
  }

  return {
    startUtc: new Date(startLocalAsUtcMs - OFFSET_MS).toISOString(),
    endUtc: new Date(endLocalAsUtcMs - OFFSET_MS).toISOString(),
    label: rango,
  };
}
