import { ratingThresholds as t } from "@/config/pricing";
import { formatChf } from "@/i18n/format";
import { ratingTexts as text } from "@/i18n/de/pricing";
import type { NormalizedOffer } from "../price-adapter";
import type { Offer, PartHistory, RatedOffer, Rating } from "../types";
import { discountSuspicion } from "./discount";
import { addDays, dailyMinima, dayOf, median, windowStats, windowValues } from "./series";

/** Vergleiche mit Faktoren wie 1,1 dürfen nicht an Gleitkommaresten scheitern. */
const EPSILON = 1e-6;

interface Reference {
  value: number;
  days30: number;
}

function reference(series: Map<string, number>, today: string): Reference | null {
  const short = windowValues(series, today, 30);
  if (short.length < t.minValidDays) return null;
  const long = windowValues(series, today, 90);
  const value =
    long.length >= t.minValidDaysLongWindow ? Math.min(median(short), median(long)) : median(short);
  return { value, days30: short.length };
}

function totalOf(offer: Offer): number | null {
  return offer.shippingRappen === null ? null : offer.priceRappen + offer.shippingRappen;
}

function isDeliverable(offer: Offer): boolean {
  return offer.availability === "in_stock" || offer.availability === "orderable";
}

/** Lieferbar, gültiger Preis, weder veraltet noch ein möglicher Preisfehler. */
export function isBuyable(offer: RatedOffer): boolean {
  return (
    isDeliverable(offer) &&
    offer.priceRappen > 0 &&
    !offer.rating.reason.startsWith(text.stale) &&
    !offer.rating.reason.startsWith(text.priceError)
  );
}

function sortGroup(offer: RatedOffer): number {
  if (offer.availability === "unavailable" || offer.priceRappen <= 0) return 2;
  return isDeliverable(offer) && offer.totalRappen !== null ? 0 : 1;
}

/** Bewertet alle Angebote eines Teils in einem Land und sortiert sie nach Gesamtpreis. */
export function rateEntry(
  offers: NormalizedOffer[],
  now: Date,
): { offers: RatedOffer[]; cheapestOfferId: string | null; history: PartHistory } {
  const today = dayOf(now);
  const histories = offers.map((entry) => entry.history);
  const totals = dailyMinima(histories, today, true);
  const items = dailyMinima(histories, today, false);
  const totalReference = reference(totals, today);
  const itemReference = reference(items, today);

  const isStale = (offer: Offer) =>
    now.getTime() - Date.parse(offer.observedAt) > t.maxAgeHours * 3_600_000;
  const current = offers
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

  const rate = ({ offer, history }: NormalizedOffer): Rating => {
    const rating = (color: Rating["color"], reason: string, provisional = false): Rating => ({
      color,
      reason,
      provisional,
      asOf: offer.observedAt,
    });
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

    const provisional = ref.days30 < t.provisionalBelowDays || offer.availability === "unknown";
    return rating(color, reason + note, provisional);
  };

  const rated = offers
    .map((entry) => ({ ...entry.offer, totalRappen: totalOf(entry.offer), rating: rate(entry) }))
    .sort(
      (a, b) =>
        sortGroup(a) - sortGroup(b) ||
        (a.totalRappen ?? a.priceRappen) - (b.totalRappen ?? b.priceRappen) ||
        a.shopId.localeCompare(b.shopId),
    );

  const days: PartHistory["days"] = [];
  const firstDay = [...totals.keys()].sort().find((day) => day >= addDays(today, -90));
  for (let day = firstDay ?? today; day < today; day = addDays(day, 1)) {
    days.push({ day, totalRappen: totals.get(day) ?? null });
  }

  return {
    offers: rated,
    cheapestOfferId:
      rated.find((offer) => sortGroup(offer) === 0 && isBuyable(offer))?.id ?? null,
    history: {
      days,
      stats30: windowStats(windowValues(totals, today, 30)),
      stats90: windowStats(windowValues(totals, today, 90)),
      simulated: offers.some((entry) => entry.offer.source === "seed"),
    },
  };
}
