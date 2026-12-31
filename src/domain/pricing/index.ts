import { ratingThresholds as t } from "@/config/pricing";
import { formatChf } from "@/i18n/format";
import { ratingTexts as text } from "@/i18n/de/pricing";
import type { NormalizedOffer } from "../price-adapter";
import type { Offer, PartHistory, RatedOffer, Rating } from "../types";
import { DISCOUNT_LOOKBACK_DAYS, discountSuspicion } from "./discount";
import { addDays, dailyMinima, dayOf, dayRange, median, windowStats, windowValues } from "./series";

/** Vergleiche mit Faktoren wie 1,1 dürfen nicht an Gleitkommaresten scheitern. */
const EPSILON = 1e-6;
/** Längster Zeitraum für Vergleichswert und Diagramm. */
const HISTORY_DAYS = 90;

/** Angebot eines Teils mit Verlauf. `removed`: Die Quelle liefert es nicht mehr. */
export type PartOffer = NormalizedOffer & { removed?: boolean };

/** Der früheste Tag, dessen Preise `rateEntry` für ein Angebot braucht. */
export function historyStart(today: string, saleStartsOn: string | null): string {
  const start = addDays(today, -HISTORY_DAYS);
  if (!saleStartsOn) return start;
  const beforeSale = addDays(saleStartsOn, -DISCOUNT_LOOKBACK_DAYS);
  return beforeSale < start ? beforeSale : start;
}

interface Reference {
  /** Median, mit dem verglichen wird, und sein Zeitraum in Tagen. */
  value: number;
  days: 30 | 90;
  /** Gültige Tage in den letzten 30. */
  validDays: number;
}

/** Median der letzten 30 Tage; liegen genug Tage aus 90 vor und ist deren Median tiefer, dieser. */
function reference(series: Map<string, number>, today: string): Reference | null {
  const short = windowValues(series, today, 30);
  if (short.length < t.minValidDays) return null;
  const long = windowValues(series, today, HISTORY_DAYS);
  const recent: Reference = { value: median(short), days: 30, validDays: short.length };
  if (long.length < t.minValidDaysLongWindow) return recent;
  const value = median(long);
  return value < recent.value ? { ...recent, value, days: HISTORY_DAYS } : recent;
}

function totalOf(offer: Offer): number | null {
  return offer.shippingRappen === null ? null : offer.priceRappen + offer.shippingRappen;
}

export function isDeliverable(offer: Pick<Offer, "availability">): boolean {
  return offer.availability === "in_stock" || offer.availability === "orderable";
}

function sortGroup(offer: RatedOffer): number {
  if (offer.availability === "unavailable" || offer.priceRappen <= 0) return 2;
  return isDeliverable(offer) && offer.totalRappen !== null ? 0 : 1;
}

/** Bewertet alle Angebote eines Teils in einem Land und sortiert sie nach Gesamtpreis. */
export function rateEntry(
  entries: PartOffer[],
  now: Date,
): { offers: RatedOffer[]; cheapestOfferId: string | null; history: PartHistory } {
  // Führt eine echte Quelle das Teil, zählen seine Beispieldaten nicht mehr.
  const real = entries.filter((entry) => entry.offer.source !== "seed");
  const used = real.length > 0 ? real : entries;
  // Entfernte Angebote werden nicht gelistet, ihr Verlauf zählt für vergangene Tage weiter.
  const listed = used.filter((entry) => !entry.removed);

  const today = dayOf(now);
  const histories = used.map((entry) => entry.history);
  const totals = dailyMinima(histories, today, true);
  const items = dailyMinima(histories, today, false);
  const totalReference = reference(totals, today);
  const itemReference = reference(items, today);

  const isStale = (offer: Offer) =>
    now.getTime() - Date.parse(offer.observedAt) > t.maxAgeHours * 3_600_000;
  const current = listed
    .map((entry) => entry.offer)
    .filter((offer) => isDeliverable(offer) && offer.priceRappen > 0 && !isStale(offer));

  const isPriceError = (offer: Offer) => {
    // Ohne genügend Verlauf dienen die aktuellen Preise anderer Händler als Massstab.
    const others = current.filter((o) => o.shopId !== offer.shopId).map((o) => o.priceRappen);
    const itemValue = itemReference?.value ?? (others.length >= 2 ? median(others) : null);
    const total = totalOf(offer);
    return (
      (itemValue !== null && offer.priceRappen < itemValue * t.errorPriceFactor) ||
      (totalReference !== null && total !== null && total < totalReference.value * t.errorPriceFactor)
    );
  };
  const comparable = current.filter((offer) => !isPriceError(offer));

  const rate = ({ offer, history }: PartOffer): Rating => {
    const rating = (
      color: Rating["color"],
      reason: string,
      provisional = false,
      compared: Rating["reference"] = null,
    ): Rating => ({ color, reason, provisional, asOf: offer.observedAt, reference: compared });
    if (offer.priceRappen <= 0) return rating("gray", text.invalid);
    if (offer.availability === "unavailable") return rating("gray", text.unavailable);
    if (isStale(offer)) return rating("gray", text.stale);
    if (isPriceError(offer)) return rating("gray", text.priceError);

    const total = totalOf(offer);
    const price = total ?? offer.priceRappen;
    const ref = total === null ? itemReference : totalReference;
    const suspicion = discountSuspicion(offer, history);
    const note = total === null ? ` ${text.itemPriceOnly}` : "";
    if (!ref) {
      return suspicion === "strong"
        ? rating("red", text.fakeDiscount + note, true)
        : rating("gray", text.shortHistory + note);
    }

    const difference = price - ref.value;
    const percent = Math.round((Math.abs(difference) / ref.value) * 100);
    let color: Rating["color"] = "yellow";
    let reason = text.usual;
    if (price >= ref.value * t.redFactor - EPSILON && difference >= t.redMinDifference) {
      color = "red";
      reason = text.above(percent);
    } else if (price <= ref.value * t.greenFactor + EPSILON && -difference >= t.greenMinDifference) {
      color = "green";
      reason = text.below(percent);
    }

    const rivals = comparable
      .filter((o) => o.shopId !== offer.shopId)
      .map((o) => (total === null ? o.priceRappen : totalOf(o)))
      .filter((value) => value !== null);
    if (rivals.length > 0) {
      const rival = Math.min(...rivals);
      const saving = price - rival;
      const muchCheaper =
        price >= rival * t.marketRedFactor - EPSILON && saving >= t.marketRedMinDifference;
      const cheaper =
        rival <= price * t.marketYellowFactor + EPSILON && saving >= t.marketYellowMinDifference;
      if ((muchCheaper && color !== "red") || (cheaper && color === "green")) {
        color = muchCheaper ? "red" : "yellow";
        reason = text.cheaperElsewhere(formatChf(saving));
      }
    }

    if (suspicion === "strong") {
      color = "red";
      reason = text.fakeDiscount;
    } else if (suspicion === "weak") {
      if (color === "green") color = "yellow";
      reason = text.smallerDiscount;
    }

    const provisional = ref.validDays < t.provisionalBelowDays || offer.availability === "unknown";
    return rating(color, reason + note, provisional, { rappen: Math.round(ref.value), days: ref.days });
  };

  const rated = listed
    .map((entry): RatedOffer => {
      const { offer } = entry;
      return {
        ...offer,
        totalRappen: totalOf(offer),
        rating: rate(entry),
        buyable: isDeliverable(offer) && offer.priceRappen > 0 && !isStale(offer) && !isPriceError(offer),
      };
    })
    .sort(
      (a, b) =>
        sortGroup(a) - sortGroup(b) ||
        (a.totalRappen ?? a.priceRappen) - (b.totalRappen ?? b.priceRappen) ||
        a.shopId.localeCompare(b.shopId),
    );

  const firstDay = [...totals.keys()].sort().find((day) => day >= addDays(today, -HISTORY_DAYS));
  const days = dayRange(firstDay ?? today, today).map((day) => ({ day, totalRappen: totals.get(day) ?? null }));

  return {
    offers: rated,
    cheapestOfferId:
      rated.find((offer) => sortGroup(offer) === 0 && offer.buyable)?.id ?? null,
    history: {
      days,
      stats30: windowStats(windowValues(totals, today, 30)),
      stats90: windowStats(windowValues(totals, today, HISTORY_DAYS)),
      simulated: used.some((entry) => entry.offer.source === "seed" && entry.history.length > 0),
    },
  };
}
