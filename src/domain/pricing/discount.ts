import { ratingThresholds as t } from "@/config/pricing";
import type { HistoryPoint, Offer } from "../types";
import { addDays, dailyMinima, dayRange, daysBetween, median, windowValues } from "./series";

/** Zeitraum vor der Aktion, in dem eine Erhöhung gesucht wird, und Tage davor als Vergleich. */
const SEARCH_DAYS = 30;
const BASE_DAYS = 14;
/** So viele Tage vor Aktionsbeginn braucht die Prüfung. */
export const DISCOUNT_LOOKBACK_DAYS = SEARCH_DAYS + BASE_DAYS;

/**
 * Sucht in den 30 Tagen vor Aktionsbeginn eine Preiserhöhung desselben Händlers,
 * anhand des Artikelpreises. `strong`: Der Aktionspreis liegt kaum unter dem Preis davor.
 */
export function discountSuspicion(offer: Offer, history: HistoryPoint[]): "strong" | "weak" | null {
  const start = offer.saleStartsOn;
  if (!start) return null;
  const prices = dailyMinima([history], start, false);

  for (const day of dayRange(addDays(start, -SEARCH_DAYS), start)) {
    const price = prices.get(day);
    const baseValues = windowValues(prices, day, BASE_DAYS);
    if (price === undefined || baseValues.length < t.fakeMinBaseDays) continue;
    // Als Beginn einer Erhöhung kommt nur ein Tag mit Anstieg in Frage.
    const last = [1, 2, 3, 4, 5, 6, 7]
      .map((back) => prices.get(addDays(day, -back)))
      .find((value) => value !== undefined);
    if (last === undefined || price <= last) continue;

    const base = median(baseValues);
    const peak = Math.max(...windowValues(prices, start, daysBetween(day, start)));
    if (peak - base < Math.max(base * t.fakeRiseFactor, t.fakeRiseMinDifference)) continue;
    return offer.priceRappen >= base * (1 - t.fakeTolerance) ? "strong" : "weak";
  }
  return null;
}
