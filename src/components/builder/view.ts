// Aufbereitung für die Anzeige des Builders: reine Funktionen, auf Server und Client nutzbar.
import { DEFAULT_FAVORITE_SHOP, DEFAULT_FAVORITE_THRESHOLD } from "@/config/pricing";
import type { StarterBuild } from "@/data/starter-builds";
import { calculateBuild } from "@/domain/build-totals";
import {
  CATEGORIES,
  type Basket,
  type BuildItem,
  type BuildPrices,
  type CatalogEntry,
  type Category,
  type CheckResult,
  type FavoriteRule,
  type OfferFilters,
  type Part,
  type RatedOffer,
  type Shop,
  type UserLocation,
} from "@/domain/types";
import { builder } from "@/i18n/de/builder";

/** Betrag eines Warenkorbs, immer mit dem, was er nicht enthält. */
export interface BasketPrice {
  rappen: number;
  /** Mindestens ein Teil fehlt oder hat kein Angebot, der Betrag ist nur eine Teilsumme. */
  partial: boolean;
  /** `false`, solange der Versand eines Shops unbekannt ist. */
  withShipping: boolean;
}

/** `incomplete`: Im Build fehlen noch Kategorien. */
export function basketPrice(basket: Basket, incomplete = false): BasketPrice | null {
  if (!basket.lines.some((line) => line.offer)) return null;
  return {
    rappen: basket.totalRappen ?? basket.itemsRappen,
    partial: incomplete || basket.missingSlugs.length > 0,
    withShipping: basket.totalRappen !== null,
  };
}

export function priceLabel({ partial, withShipping }: BasketPrice): string {
  const labels = builder.priceLabels;
  if (partial) return withShipping ? labels.partial : labels.partialItems;
  return withShipping ? labels.total : labels.items;
}

/** Aufpreis gegenüber der günstigsten Mischung. Vergleichbar nur bei gleichem Inhalt und bekanntem Versand. */
export function surcharge(basket: Basket, mix: Basket): number | null {
  if (basket.totalRappen === null || mix.totalRappen === null) return null;
  const missing = (b: Basket) => [...b.missingSlugs].sort().join();
  return missing(basket) === missing(mix) ? basket.totalRappen - mix.totalRappen : null;
}

export interface Variant {
  id: string;
  label: string;
  /** Shop, wenn alles bei einem gekauft wird. */
  shopId: string | null;
  basket: Basket;
}

export function variantsOf(prices: BuildPrices, shops: Shop[], favorite: FavoriteRule | null): Variant[] {
  const shopName = (id: string) => shops.find((shop) => shop.id === id)?.name ?? id;
  return [
    ...(favorite && prices.preferred
      ? [
          {
            id: "preferred",
            label: builder.preferred(shopName(favorite.shopId)),
            shopId: null,
            basket: prices.preferred,
          },
        ]
      : []),
    { id: "mix", label: builder.cheapestMix, shopId: null, basket: prices.cheapestMix },
    ...prices.singleShops.map((basket) => ({
      id: basket.shopId,
      label: builder.onlyShop(shopName(basket.shopId)),
      shopId: basket.shopId,
      basket,
    })),
  ];
}

export type SlotState = "missing" | "selected" | "incompatible" | "warning" | "unknown";

/** Befunde, die Handeln oder Nachprüfen verlangen. */
export function isProblem(
  check: CheckResult,
): check is CheckResult & { status: "incompatible" | "warning" | "unknown" } {
  return check.status === "incompatible" || check.status === "warning" || check.status === "unknown";
}

/** Zustand einer Kategorie: der schwerste Befund, sonst gewählt oder offen. Unbekanntes gilt nicht als passend. */
export function slotState(category: Category, filled: boolean, checks: CheckResult[]): SlotState {
  const own = checks.filter((check) => check.categories.includes(category)).map((check) => check.status);
  for (const status of ["incompatible", "warning", "unknown"] as const) {
    if (own.includes(status)) return status;
  }
  return filled ? "selected" : "missing";
}

/** Was die Seite zeigt. «pending» ist das Server-Rendering, bevor der gespeicherte Build bekannt ist. */
export type View = "pending" | "loading" | "failed" | "empty" | "build";

export function builderView({
  hydrated,
  shared,
  count,
  loading,
  failed,
}: {
  hydrated: boolean;
  /** Die Adresse enthält einen Build. */
  shared: boolean;
  /** Teile im eigenen Build. */
  count: number;
  loading: boolean;
  failed: boolean;
}): View {
  if (!hydrated) return shared ? "loading" : "pending";
  const needsParts = count > 0 || shared;
  if (needsParts && loading) return "loading";
  if (needsParts && failed) return "failed";
  return count === 0 ? "empty" : "build";
}

/** Warum ein Teil in der gewählten Kaufvariante kein Angebot hat. */
export function missingReason(all: RatedOffer[], filtered: RatedOffer[], onlyShop: string | null): string {
  if (onlyShop && filtered.some((offer) => offer.buyable)) return builder.notAtShop(onlyShop);
  if (all.some((offer) => offer.buyable) && !filtered.some((offer) => offer.buyable)) return builder.noOffer;
  return all.length > 0 ? builder.notDeliverable : builder.noAmount;
}

/** Kategorie, bei der die Lösung eines Befunds angeboten wird. */
export function solutionCategory(check: CheckResult, filled: ReadonlySet<Category>): Category {
  return check.swap?.[0] ?? check.categories.find((category) => filled.has(category)) ?? check.categories[0]!;
}

/** Kategorien, deren Teile Tauschvorschläge brauchen: die des Builds und die der Befunde. */
export function swapCategories(items: BuildItem[], parts: Map<string, Part>, problems: CheckResult[]): Category[] {
  const wanted = new Set([
    ...items.flatMap((item) => parts.get(item.slug)?.category ?? []),
    ...problems.flatMap((check) => check.swap ?? []),
  ]);
  return CATEGORIES.filter((category) => wanted.has(category));
}

/** Eine Zeile zu Standort und Angebotsfiltern. */
export function filterSummary(location: UserLocation | null, filters: OfferFilters): string {
  return [
    location ? `${location.zip} ${location.city}` : builder.noLocation,
    // Ohne Standort wirkt der Umkreisfilter nicht.
    location && filters.pickupWithinKm !== null ? builder.pickupWithin(filters.pickupWithinKm) : null,
    filters.deliveryOnly ? builder.deliveryOnly : null,
    filters.domesticOnly ? builder.domesticOnly : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** Budget aus dem Eingabefeld in Rappen. Leer heisst ohne Budget, Ungültiges ändert nichts. */
export function parseBudget(value: string): number | null | undefined {
  if (value.trim() === "") return null;
  const francs = Number(value);
  return Number.isFinite(francs) ? Math.round(Math.min(100_000, Math.max(0, francs)) * 100) : undefined;
}

export interface StarterSummary extends StarterBuild {
  price: BasketPrice | null;
  /** Ältester Preisstand der eingerechneten Angebote. */
  observedAt: string | null;
}

/** Preis eines Start-Builds mit der Standardregel, wie ihn die Zusammenfassung nach dem Laden zeigt. */
export function summarizeStarter(build: StarterBuild, entries: CatalogEntry[], shops: Shop[]): StarterSummary {
  const offers = new Map(entries.map((entry) => [entry.part.slug, entry.offers]));
  const { preferred, cheapestMix } = calculateBuild(
    build.items.map((item) => ({ ...item, offers: offers.get(item.slug) ?? [] })),
    shops,
    { shopId: DEFAULT_FAVORITE_SHOP, thresholdRappen: DEFAULT_FAVORITE_THRESHOLD },
  );
  const basket = preferred ?? cheapestMix;
  const days = basket.lines.flatMap((line) => line.offer?.observedAt ?? []).sort();
  return { ...build, price: basketPrice(basket), observedAt: days[0] ?? null };
}
