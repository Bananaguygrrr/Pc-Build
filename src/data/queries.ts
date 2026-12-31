import "server-only";
import { DEMO_NOW } from "@/config/pricing";
import { rateEntry } from "@/domain/pricing";
import type { Catalog, CatalogEntry, Category, PartHistory } from "@/domain/types";
import postalCodes from "./postal-codes.json";
import { seedOffers } from "./seed/offers";
import { parts } from "./seed/parts";
import { branches, shops } from "./seed/shops";

/** Nach Zeichencode, also Grossbuchstaben zuerst: In dieser Reihenfolge stehen Teile bei gleichem Preis. */
function sorted<T>(items: T[], key: (item: T) => string): T[] {
  return [...items].sort((a, b) => (key(a) < key(b) ? -1 : 1));
}

const shopList = sorted(shops, (shop) => shop.name);
const zipList = sorted(postalCodes, (code) => `${code.zip}\n${code.city}`);

/** Jedes Teil mit bewerteten Angeboten. Die Daten ändern sich nur mit dem Code, darum wird einmal gerechnet. */
const rated = new Map(
  sorted(parts, (part) => [part.category, part.manufacturer, part.name].join("\n")).map((part) => {
      const { offers, cheapestOfferId, history } = rateEntry(
        seedOffers.filter((entry) => entry.offer.partSlug === part.slug),
        DEMO_NOW,
      );
      const entry: CatalogEntry = { part, offers, cheapestOfferId };
      return [part.slug, { entry, history }] as const;
    }),
);

const entries = [...rated.values()].map(({ entry }) => entry);

export function getCatalog(): Catalog {
  return { entries, shops: shopList, branches };
}

export function getShopData() {
  return { shops: shopList, branches };
}

/** Teile der genannten Kategorien und die einzeln genannten. */
export function getEntries({ categories = [], slugs = [] }: { categories?: Category[]; slugs?: string[] }) {
  return entries.filter(({ part }) => categories.includes(part.category) || slugs.includes(part.slug));
}

export function getPartDetail(slug: string): { entry: CatalogEntry; history: PartHistory } | null {
  return rated.get(slug) ?? null;
}

export function getPostalCodes() {
  return zipList;
}
