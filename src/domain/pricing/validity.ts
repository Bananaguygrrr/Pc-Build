import { ratingThresholds as t } from "@/config/pricing";
import { addDays, dayOf } from "./series";

const HOUR = 3_600_000;
/** So lange wird eine Bewertung höchstens wiederverwendet. */
const MAX_AGE_MS = 5 * 60_000;

/** Nächste Mitternacht in Europe/Zurich, egal ob Sommer- oder Winterzeit. */
function nextMidnight(now: Date): number {
  const day = addDays(dayOf(now), 1);
  const winter = Date.parse(`${day}T00:00:00+01:00`);
  return dayOf(new Date(winter - HOUR)) === day ? winter - HOUR : winter;
}

/**
 * Bis wann (Echtzeit in ms) eine Bewertung gilt: bis ein Angebot veraltet, der Kalendertag wechselt
 * oder die Cache-Frist einer Quelle greift, höchstens ein paar Minuten.
 * `cacheLimits` enthält die Fristen der Quellen in Millisekunden.
 */
export function ratingValidUntil(
  offers: { observedAt: string; source: string }[],
  now: Date,
  cacheLimits: ReadonlyMap<string, number>,
): number {
  const at = now.getTime();
  const moments = [at + MAX_AGE_MS, nextMidnight(now)];
  for (const { observedAt, source } of offers) {
    const observed = Date.parse(observedAt);
    // Jeweils eine Millisekunde nach der Grenze, ab dann gilt etwas anderes.
    moments.push(observed + t.maxAgeHours * HOUR + 1);
    const limit = cacheLimits.get(source);
    // Das Angebot läuft ab, und die Grenze für alte Verlaufstage rückt zu Mitternacht plus Frist vor.
    if (limit !== undefined) moments.push(observed + limit + 1, nextMidnight(new Date(at - limit)) + limit);
  }
  return Math.min(...moments.filter((moment) => moment > at));
}
