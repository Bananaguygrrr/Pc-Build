import { DEMO_SHOP } from "@/config/pricing";
import type { NormalizedOffer, PriceAdapter } from "@/domain/price-adapter";
import type { Availability, HistoryPoint } from "@/domain/types";
import prices from "./prices.json";

/** Ein Preis aus der Liste, plus was für den simulierten Verlauf gebraucht wird. */
export interface SeedRow {
  partSlug: string;
  shopId: string;
  priceRappen: number;
  shippingRappen: number | null;
  /** Lager- oder Liefertext der Produktseite. */
  status: string;
  url: string;
  seller: string | null;
  /** Früherer Preis im Verhältnis zum heutigen. Über 1 heisst: gesunken. */
  pastFactor?: number;
  /** Nur so viele Tage Verlauf vorhanden. */
  historyDays?: number;
  /** Demo eines Rabatts nach vorheriger Preiserhöhung. */
  fakeSale?: { startsOn: string; strikeRappen: number };
}

const HISTORY_DAYS = 90;
const LAST_HISTORY_DAY = Date.UTC(2026, 11, 29);
const OBSERVED_AT = "2026-12-30T21:00:00Z";
/** So lange vor einer Fake-Aktion liegt der angehobene Preis. */
const RAISED_DAYS = 12;

const days = Array.from({ length: HISTORY_DAYS }, (_, index) =>
  new Date(LAST_HISTORY_DAY - (HISTORY_DAYS - 1 - index) * 86_400_000).toISOString().slice(0, 10),
);

/** Abweichungen vom ruhigen Verlauf, je `Teil@Shop`, damit alle Ampelfarben vorkommen. */
const scenarios: Record<string, Pick<SeedRow, "pastFactor" | "historyDays">> = {
  "amd-ryzen-7-9800x3d@interdiscount": { pastFactor: 1.15 },
  "amd-ryzen-5-9600x@galaxus": { pastFactor: 1.1 },
  "amd-ryzen-5-9600x@digitec": { pastFactor: 1.1 },
  "corsair-rm850e-2025-850w@brack": { pastFactor: 1.12 },
  "corsair-rm850e-2025-850w@galaxus": { pastFactor: 1.12 },
  "corsair-rm850e-2025-850w@digitec": { pastFactor: 1.12 },
  // Zu wenig Verlauf für eine Bewertung.
  ...Object.fromEntries(
    ["galaxus", "digitec", "brack", "interdiscount", "mediamarkt"].map((shop) => [
      `be-quiet-pure-power-13-m-850w@${shop}`,
      { historyDays: 10 },
    ]),
  ),
  // Vorläufige Bewertung.
  ...Object.fromEntries(
    ["galaxus", "digitec", "brack", "interdiscount"].map((shop) => [
      `be-quiet-dark-rock-pro-6@${shop}`,
      { historyDays: 18 },
    ]),
  ),
};

/** Teurer als die echten Angebote, damit die Demo nie als günstigstes erscheint. */
const fakeDiscountDemo: SeedRow = {
  partSlug: "corsair-rm850x-850w",
  shopId: DEMO_SHOP,
  priceRappen: 13_900,
  shippingRappen: 900,
  status: "Erfundenes Angebot zur Demonstration",
  url: "https://pixelgipfel.example",
  seller: null,
  fakeSale: { startsOn: "2026-12-23", strikeRappen: 16_900 },
};

/** FNV-1a: gleicher Text ergibt immer die gleiche Zahl. */
function hash(text: string): number {
  let value = 2166136261;
  for (const char of text) value = Math.imul(value ^ char.charCodeAt(0), 16777619) >>> 0;
  return value;
}

function availabilityOf(status: string): Availability {
  if (/Nicht verfügbar|nicht lieferbar|keine Lieferung|auf Anfrage/.test(status)) return "unavailable";
  if (/bestellt;/.test(status)) return "orderable";
  if (/an Lager|Sofort verfügbar|Online verfügbar|am (Montag|Dienstag) geliefert/.test(status)) return "in_stock";
  return /Lieferung|geliefert/.test(status) ? "orderable" : "unknown";
}

/** Die Preisliste enthält keinen Verlauf. Er wird rund um den echten Preis simuliert. */
function historyOf(row: SeedRow, availability: Availability): HistoryPoint[] {
  const id = `${row.partSlug}@${row.shopId}`;
  const saleIndex = row.fakeSale ? days.indexOf(row.fakeSale.startsOn) : HISTORY_DAYS;

  return days.map((day, index) => {
    const tooEarly = index < HISTORY_DAYS - (row.historyDays ?? HISTORY_DAYS);
    const gap = !row.historyDays && hash(`${id}:${day}`) % 29 === 0;
    // Nicht lieferbare Angebote sollen den Marktvergleich nicht verfälschen.
    if (availability === "unavailable") {
      return { day, priceRappen: null, shippingRappen: null, state: "unavailable" };
    }
    if (tooEarly || gap) return { day, priceRappen: null, shippingRappen: null, state: "missing" };

    // Kleine Schwankung, die jeweils eine Woche anhält.
    const wiggle = 1 + ((hash(`${id}:${Math.floor(index / 7)}`) % 3) - 1) * 0.007;
    const raised = row.fakeSale && index >= saleIndex - RAISED_DAYS && index < saleIndex;
    const factor = raised ? row.fakeSale!.strikeRappen / row.priceRappen : (row.pastFactor ?? 1);
    // Die letzten Tage vor heute zeigen schon den neuen Preis.
    const current = index >= saleIndex || (row.pastFactor !== undefined && index >= HISTORY_DAYS - 3);
    const priceRappen = Math.round((row.priceRappen * wiggle * (current ? 1 : factor)) / 5) * 5;
    return { day, priceRappen, shippingRappen: row.shippingRappen, state: "available" };
  });
}

function normalize(row: SeedRow): NormalizedOffer {
  const id = `${row.partSlug}-${row.shopId}`;
  const availability = availabilityOf(row.status);
  return {
    offer: {
      id,
      partSlug: row.partSlug,
      shopId: row.shopId,
      country: "CH",
      currency: "CHF",
      priceRappen: row.priceRappen,
      shippingRappen: row.shippingRappen,
      availability: row.fakeSale ? "in_stock" : availability,
      deliveryNote: row.fakeSale ? row.status : row.status.replace(/^Hinweis: Maximal \d+ Stück /, ""),
      seller: row.seller,
      // Die Preisliste sagt nichts zur Abholung.
      pickup: null,
      strikePriceRappen: row.fakeSale?.strikeRappen ?? null,
      saleStartsOn: row.fakeSale?.startsOn ?? null,
      url: row.url,
      affiliate: false,
      source: "seed",
      observedAt: OBSERVED_AT,
    },
    history: historyOf(row, row.fakeSale ? "in_stock" : availability),
  };
}

export const seedAdapter = {
  source: { id: "seed", permission: "pending", termsUrl: null, cacheLimitHours: null },
  fetch: async (country) =>
    country === "CH"
      ? [...prices.map((row) => ({ ...row, ...scenarios[`${row.partSlug}@${row.shopId}`] })), fakeDiscountDemo]
      : [],
  normalize,
} satisfies PriceAdapter<SeedRow>;
