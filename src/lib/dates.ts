/**
 * Fechas en horario argentino (UTC-3, sin horario de verano). El servidor
 * corre en UTC: sin esto, las ventas después de las 21 h caían en el día
 * siguiente.
 */
const OFFSET_MS = 3 * 60 * 60 * 1000;

/** Fecha argentina "YYYY-MM-DD" de un instante. */
export function arDay(date: Date): string {
  return new Date(date.getTime() - OFFSET_MS).toISOString().slice(0, 10);
}

/** Primer día (YYYY-MM-DD, horario argentino) del período actual. */
export function periodStartDay(unit: "today" | "week" | "month", now = new Date()): string {
  const d = new Date(now.getTime() - OFFSET_MS);
  if (unit === "week") d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); // lunes
  if (unit === "month") d.setUTCDate(1);
  return d.toISOString().slice(0, 10);
}

/** Medianoche argentina de ese día, como instante. */
export function arMidnight(day: string): Date {
  return new Date(`${day}T00:00:00-03:00`);
}

/** "2026-12-31" → fin de ese día en Argentina. Otros formatos se respetan. */
export function endOfArDay(value: string): Date {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T23:59:59.999-03:00`) : new Date(value);
}
