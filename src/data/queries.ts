import "server-only";
import { fitChecks } from "@/components/part/build-fit";
import { bestOffer } from "@/components/shared/offers";
import { DEMO_NOW } from "@/config/pricing";
import { compareByName, facetsOf, filterListings, sortListings, type PartFilters, type SortKey } from "@/domain/catalog";
import { rateEntry } from "@/domain/pricing";
import type { BuildItem, Catalog, CatalogEntry, Category, Part, PartHistory } from "@/domain/types";
import { importedParts } from "./opendb";
import { seedOffers } from "./seed/offers";
import { parts } from "./seed/parts";
import { shops } from "./seed/shops";

interface Rated {
  entry: CatalogEntry;
  history: PartHistory;
}

/** Nach Zeichencode, also Grossbuchstaben zuerst: In dieser Reihenfolge stehen Teile bei gleichem Preis. */
function sorted<T>(items: T[], key: (item: T) => string): T[] {
  return [...items].sort((a, b) => (key(a) < key(b) ? -1 : 1));
}

const shopList = sorted(shops, (shop) => shop.name);

/** Die eigenen Teile mit bewerteten Angeboten. Die Daten ändern sich nur mit dem Code, darum wird einmal gerechnet. */
const curated = new Map<string, Rated>(
  sorted(parts, (part) => [part.category, part.manufacturer, part.name].join("\n")).map((part) => {
    const { offers, cheapestOfferId, history } = rateEntry(
      seedOffers.filter((entry) => entry.offer.partSlug === part.slug),
      DEMO_NOW,
    );
    return [part.slug, { entry: { part, offers, cheapestOfferId }, history }];
  }),
);

const curatedEntries = [...curated.values()].map(({ entry }) => entry);

let everything: { bySlug: Map<string, Rated>; byName: CatalogEntry[] } | undefined;

/** Eigene und übernommene Teile. Erst beim ersten Bedarf geladen, damit Start und Build schlank bleiben. */
function all() {
  if (!everything) {
    const { history } = rateEntry([], DEMO_NOW);
    const imported = importedParts().map(
      (part): [string, Rated] => [part.slug, { entry: { part, offers: [], cheapestOfferId: null }, history }],
    );
    const bySlug = new Map([...curated, ...imported]);
    const byName = [...bySlug.values()].map(({ entry }) => entry).sort((a, b) => compareByName(a.part, b.part));
    everything = { bySlug, byName };
  }
  return everything;
}

const lookup = (slug: string): Rated | undefined => curated.get(slug) ?? all().bySlug.get(slug);

/** Die eigenen Teile, also die mit Preisen. */
export function getCatalog(): Catalog {
  return { entries: curatedEntries, shops: shopList };
}

export function getShops() {
  return shopList;
}

/** Die eigenen Teile der genannten Kategorien und die einzeln genannten, auch übernommene. */
export function getEntries({ categories = [], slugs = [] }: { categories?: Category[]; slugs?: string[] }) {
  const listed = curatedEntries.filter(({ part }) => categories.includes(part.category) || slugs.includes(part.slug));
  const others = slugs.filter((slug) => !curated.has(slug)).flatMap((slug) => lookup(slug)?.entry ?? []);
  return [...listed, ...others];
}

export function getPartDetail(slug: string): Rated | null {
  return lookup(slug) ?? null;
}

export interface Search {
  category: Category | null;
  query: string;
  filters: PartFilters;
  sort: SortKey;
  /** Der Build, zu dem die Teile passen sollen: Unpassende stehen hinten. */
  fit?: { items: BuildItem[]; replaces?: string; only: boolean };
  offset: number;
  limit: number;
}

const facetCache = new Map<Category | null, ReturnType<typeof facetsOf>>();

/** Suche, Filter und Sortierung über alle Teile, seitenweise. */
export function searchParts({ category, query, filters, sort, fit, offset, limit }: Search) {
  const { byName } = all();
  const pool = category ? byName.filter(({ part }) => part.category === category) : byName;
  const listings = pool.map((entry) => ({ part: entry.part, offer: bestOffer(entry.offers), entry }));
  let found = sortListings(filterListings(listings, query, filters), sort, true);

  if (fit) {
    const known = new Map<string, Part>(getEntries({ slugs: fit.items.map((item) => item.slug) }).map(({ part }) => [part.slug, part]));
    const unfit = new Set(
      found.filter(({ part }) =>
        fitChecks(fit.items, known, part, fit.replaces).problems.some((check) => check.status === "incompatible"),
      ),
    );
    const fitting = found.filter((listing) => !unfit.has(listing));
    found = fit.only ? fitting : [...fitting, ...unfit];
  }

  let facets = facetCache.get(category);
  if (!facets) facetCache.set(category, (facets = facetsOf(category, pool.map(({ part }) => part))));

  return { entries: found.slice(offset, offset + limit).map(({ entry }) => entry), total: found.length, facets };
}

export type SearchResult = ReturnType<typeof searchParts>;
