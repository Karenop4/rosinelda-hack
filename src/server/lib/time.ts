const GUAYAQUIL_OFFSET_HOURS = -5;
const OFFSET_MS = GUAYAQUIL_OFFSET_HOURS * 60 * 60 * 1000;

/**
 * Devuelve el rango [inicioUtcIso, finUtcIso) correspondiente al día actual
 * en zona horaria America/Guayaquil (UTC-5, sin horario de verano).
 */
export function getGuayaquilDayRangeUtc(referenceDate: Date = new Date()): {
  startUtc: string;
  endUtc: string;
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

  const mm = String(month + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');

  return {
    startUtc,
    endUtc,
    dateLabel: `${year}-${mm}-${dd}`,
  };
}
