import type { HistoryPoint, WindowStats } from "../types";

const zurichDay = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: "Europe/Zurich",
});

/** Kalendertag in Europe/Zurich als `YYYY-MM-DD`. */
export function dayOf(date: Date): string {
  return zurichDay.format(date);
}

export function addDays(day: string, count: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}

/** Alle Kalendertage ab `from` bis und ohne `before`. */
export function dayRange(from: string, before: string): string[] {
  return Array.from({ length: Math.max(0, daysBetween(from, before)) }, (_, i) => addDays(from, i));
}

export function daysBetween(from: string, to: string): number {
  return (Date.parse(to) - Date.parse(from)) / 86_400_000;
}

/** `values` darf nicht leer sein. */
export function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
}

/** Günstigster lieferbarer Preis pro Tag vor `today`. Tage ohne Wert fehlen. */
export function dailyMinima(
  histories: HistoryPoint[][],
  today: string,
  withShipping: boolean,
): Map<string, number> {
  const minima = new Map<string, number>();
  for (const { day, state, priceRappen, shippingRappen } of histories.flat()) {
    if (day >= today || state !== "available" || priceRappen === null || priceRappen <= 0) continue;
    if (withShipping && shippingRappen === null) continue;
    const value = priceRappen + (withShipping ? shippingRappen! : 0);
    minima.set(day, Math.min(value, minima.get(day) ?? value));
  }
  return minima;
}

/** Werte der letzten `length` Kalendertage vor `end`. */
export function windowValues(series: Map<string, number>, end: string, length: number): number[] {
  const start = addDays(end, -length);
  return [...series].filter(([day]) => day >= start && day < end).map(([, value]) => value);
}

export function windowStats(values: number[]): WindowStats | null {
  if (values.length === 0) return null;
  return {
    validDays: values.length,
    average: Math.round(values.reduce((sum, value) => sum + value, 0) / values.length),
    median: Math.round(median(values)),
    min: Math.min(...values),
    max: Math.max(...values),
  };
}
