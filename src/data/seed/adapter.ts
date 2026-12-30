import type { NormalizedOffer, PriceAdapter } from "@/domain/price-adapter";
import type { Availability, HistoryPoint, Shop } from "@/domain/types";
import { seedRows, type SeedRow } from "./offers";
import { shops } from "./shops";

const HISTORY_DAYS = 90;
const LAST_HISTORY_DAY = Date.UTC(2026, 11, 29);
const OBSERVED_AT = "2026-12-30T05:00:00Z";
/** So lange vor einer Fake-Aktion liegt der angehobene Preis. */
const RAISED_DAYS = 12;

const days = Array.from({ length: HISTORY_DAYS }, (_, index) =>
  new Date(LAST_HISTORY_DAY - (HISTORY_DAYS - 1 - index) * 86_400_000).toISOString().slice(0, 10),
);

/** Übliche Abweichung eines Shops vom Marktpreis. */
const shopMarkup: Record<string, number> = {
  galaxus: 0,
  digitec: 0.008,
  brack: 0.015,
  interdiscount: 0.025,
  mediamarkt: 0.03,
  pixelgipfel: 0.01,
  alternate: -0.005,
};

const deliveryDays: Record<Availability, [number, number] | null> = {
  in_stock: [1, 2],
  orderable: [4, 8],
  unknown: null,
  unavailable: null,
};

/** FNV-1a: gleicher Text ergibt immer die gleiche Zahl. */
function hash(text: string): number {
  let value = 2166136261;
  for (const char of text) value = Math.imul(value ^ char.charCodeAt(0), 16777619) >>> 0;
  return value;
}

/** Ganze Franken minus zehn Rappen. */
const toPrice = (chf: number) => Math.round(chf) * 100 - 10;

function shippingFor(shop: Shop, priceRappen: number): number | null {
  const { shippingRappen, freeShippingFromRappen } = shop;
  return freeShippingFromRappen !== null && priceRappen >= freeShippingFromRappen ? 0 : shippingRappen;
}

/** Bei Interdiscount und MediaMarkt ist die Abholung nicht bestätigt. */
function pickupFor(shopId: string, availability: Availability): boolean | null {
  if (shopId === "interdiscount" || shopId === "mediamarkt") return null;
  return shopId !== "alternate" && availability === "in_stock";
}

function normalize(row: SeedRow): NormalizedOffer {
  const shop = shops.find((entry) => entry.id === row.shopId);
  if (!shop) throw new Error(`Unbekannter Shop: ${row.shopId}`);
  const id = `${row.partSlug}-${row.shopId}`;
  const usual = row.usualChf * (1 + (shopMarkup[row.shopId] ?? 0));
  /** Kleine Schwankung, die jeweils eine Woche anhält. */
  const level = (index: number) => usual * (1 + ((hash(`${id}:${Math.floor(index / 7)}`) % 3) - 1) * 0.007);
  const availability = row.availability ?? "in_stock";
  const saleIndex = row.saleStartsOn ? days.indexOf(row.saleStartsOn) : HISTORY_DAYS;

  const history: HistoryPoint[] = days.map((day, index) => {
    const gone = availability === "unavailable" && index >= HISTORY_DAYS - 9;
    const tooEarly = index < HISTORY_DAYS - (row.historyDays ?? HISTORY_DAYS);
    const gap = !row.historyDays && hash(`${id}:${day}`) % 29 === 0;
    if (gone || tooEarly || gap) {
      return { day, priceRappen: null, shippingRappen: null, state: gone ? "unavailable" : "missing" };
    }
    const raised = row.raisedBeforeSale && index >= saleIndex - RAISED_DAYS && index < saleIndex;
    const sale = index >= saleIndex ? (row.todayFactor ?? 1) : 1;
    const priceRappen = toPrice(level(index) * (raised ? (row.strikeFactor ?? 1) : sale));
    return { day, priceRappen, shippingRappen: shippingFor(shop, priceRappen), state: "available" };
  });

  const priceRappen = toPrice(level(HISTORY_DAYS - 1) * (row.todayFactor ?? 1));

  return {
    offer: {
      id,
      partSlug: row.partSlug,
      shopId: shop.id,
      country: "CH",
      currency: "CHF",
      priceRappen,
      shippingRappen: shippingFor(shop, priceRappen),
      availability,
      deliveryDays: deliveryDays[availability],
      pickup: pickupFor(shop.id, availability),
      strikePriceRappen: row.strikeFactor ? toPrice(usual * row.strikeFactor) : null,
      saleStartsOn: row.saleStartsOn ?? null,
      url: shop.website,
      affiliate: false,
      source: "seed",
      observedAt: row.observedAt ?? OBSERVED_AT,
    },
    history,
  };
}

export const seedAdapter = {
  source: { id: "seed", permission: "granted", termsUrl: null, cacheLimitHours: null },
  fetch: async (country) => (country === "CH" ? seedRows : []),
  normalize,
} satisfies PriceAdapter<SeedRow>;
