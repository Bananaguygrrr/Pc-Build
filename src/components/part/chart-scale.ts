const DAY_MS = 86_400_000;

interface ChartDay {
  /** Tage seit dem Beginn des Fensters. */
  index: number;
  day: string;
  totalRappen: number | null;
}

/** Die letzten `range` Kalendertage bis zum letzten Verlaufstag. Fehlende Tage bleiben Lücken. */
export function windowDays(days: { day: string; totalRappen: number | null }[], range: number): ChartDay[] {
  const last = days.at(-1);
  if (!last) return [];
  const start = Date.parse(last.day) - (range - 1) * DAY_MS;
  const known = new Map(days.map((entry) => [entry.day, entry.totalRappen]));
  return Array.from({ length: range }, (_, index) => {
    const day = new Date(start + index * DAY_MS).toISOString().slice(0, 10);
    return { index, day, totalRappen: known.get(day) ?? null };
  });
}

/** Zusammenhängende Abschnitte mit Preis, damit die Linie an Lücken abbricht. */
export function segments(days: ChartDay[]): (ChartDay & { totalRappen: number })[][] {
  const result: (ChartDay & { totalRappen: number })[][] = [];
  let open = false;
  for (const entry of days) {
    if (entry.totalRappen === null) {
      open = false;
      continue;
    }
    if (!open) result.push([]);
    result.at(-1)!.push({ ...entry, totalRappen: entry.totalRappen });
    open = true;
  }
  return result;
}

/** Runde Achsenwerte, die den Bereich umschliessen. */
export function ticks(min: number, max: number): number[] {
  const rough = Math.max(max - min, 100) / 3;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].find((factor) => factor * magnitude >= rough)! * magnitude;
  const first = Math.floor(min / step) * step;
  const count = Math.max(1, Math.ceil((max - first) / step));
  return Array.from({ length: count + 1 }, (_, i) => first + i * step);
}
