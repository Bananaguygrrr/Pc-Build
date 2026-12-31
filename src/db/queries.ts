import "server-only";
import { asc, eq } from "drizzle-orm";
import { connection } from "next/server";
import { DEMO_NOW } from "@/config/pricing";
import type { NormalizedOffer } from "@/domain/price-adapter";
import { rateEntry } from "@/domain/pricing";
import { specSchemas } from "@/domain/specs";
import type { Branch, Catalog, CatalogEntry, Category, Part, PartHistory, PostalCode, Shop } from "@/domain/types";
import { getDb } from "./client";
import { offers, parts, postalCodes, priceHistory, shops, storeBranches } from "./schema";

const COUNTRY = "CH";

interface Store {
  parts: Part[];
  shops: Shop[];
  branches: Branch[];
  offers: Map<string, NormalizedOffer[]>;
  postalCodes: PostalCode[];
}

const shared = globalThis as typeof globalThis & { pcBuildStore?: Promise<Store> };

function groupBy<T>(rows: T[], key: (row: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const row of rows) {
    const group = groups.get(key(row));
    if (group) group.push(row);
    else groups.set(key(row), [row]);
  }
  return groups;
}

async function load(): Promise<Store> {
  const db = await getDb();
  const [partRows, shopRows, branchRows, offerRows, historyRows, zipRows] = await Promise.all([
    db.select().from(parts).orderBy(asc(parts.category), asc(parts.manufacturer), asc(parts.name)),
    db.select().from(shops).orderBy(asc(shops.name)),
    db.select().from(storeBranches).where(eq(storeBranches.country, COUNTRY)),
    db.select().from(offers).where(eq(offers.country, COUNTRY)),
    db.select().from(priceHistory).orderBy(asc(priceHistory.day)),
    db
      .select({ zip: postalCodes.zip, city: postalCodes.city, lat: postalCodes.lat, lon: postalCodes.lon })
      .from(postalCodes)
      .where(eq(postalCodes.country, COUNTRY))
      .orderBy(asc(postalCodes.zip), asc(postalCodes.city)),
  ]);

  const histories = groupBy(historyRows, (row) => row.offerId);
  const normalized = offerRows.map((row): NormalizedOffer => ({
    offer: { ...row, observedAt: new Date(row.observedAt).toISOString() },
    history: (histories.get(row.id) ?? []).map(({ day, priceRappen, shippingRappen, state }) => ({
      day,
      priceRappen,
      shippingRappen,
      state,
    })),
  }));

  return {
    parts: partRows.map(({ lengthMm, widthMm, heightMm, specs, ...part }) => {
      const schema = specSchemas[part.category as Part["category"]];
      return { ...part, specs: schema.parse(specs), dimensions: { lengthMm, widthMm, heightMm } } as Part;
    }),
    shops: shopRows,
    branches: branchRows,
    offers: groupBy(normalized, ({ offer }) => offer.partSlug),
    postalCodes: zipRows,
  };
}

async function getStore(): Promise<Store> {
  // Erst bei der Anfrage lesen, damit der Build keine Datenbank braucht.
  await connection();
  shared.pcBuildStore ??= load().catch((error: unknown) => {
    shared.pcBuildStore = undefined;
    throw error;
  });
  return shared.pcBuildStore;
}

/** Nach einem Import aufrufen. */
export function invalidateStore(): void {
  shared.pcBuildStore = undefined;
}

function rate(store: Store, part: Part): { entry: CatalogEntry; history: PartHistory } {
  const partOffers = store.offers.get(part.slug) ?? [];
  // Beispieldaten beziehen sich auf einen festen Zeitpunkt, sonst wären sie sofort veraltet.
  const now = partOffers.every(({ offer }) => offer.source === "seed") ? DEMO_NOW : new Date();
  const { offers, cheapestOfferId, history } = rateEntry(partOffers, now);
  return { entry: { part, offers, cheapestOfferId }, history };
}

export async function getCatalog(): Promise<Catalog> {
  const store = await getStore();
  return {
    entries: store.parts.map((part) => rate(store, part).entry),
    shops: store.shops,
    branches: store.branches,
  };
}

export async function getShopData(): Promise<{ shops: Shop[]; branches: Branch[] }> {
  const { shops, branches } = await getStore();
  return { shops, branches };
}

/** Teile der genannten Kategorien und die einzeln genannten, mit bewerteten Angeboten. */
export async function getEntries({
  categories = [],
  slugs = [],
}: {
  categories?: Category[];
  slugs?: string[];
}): Promise<CatalogEntry[]> {
  const store = await getStore();
  return store.parts
    .filter((part) => categories.includes(part.category) || slugs.includes(part.slug))
    .map((part) => rate(store, part).entry);
}

export async function getPartDetail(
  slug: string,
): Promise<{ entry: CatalogEntry; history: PartHistory; shops: Shop[]; branches: Branch[] } | null> {
  const store = await getStore();
  const part = store.parts.find((candidate) => candidate.slug === slug);
  return part ? { ...rate(store, part), shops: store.shops, branches: store.branches } : null;
}

export async function getPostalCodes(): Promise<PostalCode[]> {
  return (await getStore()).postalCodes;
}
