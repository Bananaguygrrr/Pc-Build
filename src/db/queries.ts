import "server-only";
import { and, asc, eq, gte, inArray } from "drizzle-orm";
import { connection } from "next/server";
import { DEMO_NOW } from "@/config/pricing";
import { historyStart, rateEntry, type PartOffer } from "@/domain/pricing";
import { dayOf } from "@/domain/pricing/series";
import { ratingValidUntil } from "@/domain/pricing/validity";
import { specSchemas } from "@/domain/specs";
import type {
  Branch,
  Catalog,
  CatalogEntry,
  Category,
  HistoryPoint,
  Part,
  PartHistory,
  PostalCode,
  Shop,
} from "@/domain/types";
import { getDb } from "./client";
import { liveAdapters } from "./import";
import { offers, parts, postalCodes, priceHistory, shops, storeBranches } from "./schema";

const COUNTRY = "CH";

interface Rated {
  entry: CatalogEntry;
  history: PartHistory;
}

/** Stammdaten und die zuletzt berechneten Bewertungen. Preise und Verlauf bleiben in der Datenbank. */
interface Store {
  parts: Part[];
  shops: Shop[];
  branches: Branch[];
  postalCodes: PostalCode[];
  ratings: Map<string, Rated & { validUntil: number }>;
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
  const [partRows, shopRows, branchRows, zipRows] = await Promise.all([
    db.select().from(parts).orderBy(asc(parts.category), asc(parts.manufacturer), asc(parts.name)),
    db.select().from(shops).orderBy(asc(shops.name)),
    db.select().from(storeBranches).where(eq(storeBranches.country, COUNTRY)),
    db
      .select({ zip: postalCodes.zip, city: postalCodes.city, lat: postalCodes.lat, lon: postalCodes.lon })
      .from(postalCodes)
      .where(eq(postalCodes.country, COUNTRY))
      .orderBy(asc(postalCodes.zip), asc(postalCodes.city)),
  ]);

  return {
    parts: partRows.map(({ lengthMm, widthMm, heightMm, specs, ...part }) => {
      const schema = specSchemas[part.category as Part["category"]];
      return { ...part, specs: schema.parse(specs), dimensions: { lengthMm, widthMm, heightMm } } as Part;
    }),
    shops: shopRows,
    branches: branchRows,
    postalCodes: zipRows,
    ratings: new Map(),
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

/** Lädt Angebote und Verlauf der Teile und bewertet sie. */
async function computeRatings(selected: Part[], now: Date): Promise<(Rated & { validUntil: number })[]> {
  const db = await getDb();
  const slugs = selected.map((part) => part.slug);
  const limits = new Map(
    liveAdapters.flatMap(({ source }) =>
      source.cacheLimitHours === null ? [] : [[source.id, source.cacheLimitHours * 3_600_000] as const],
    ),
  );
  /** Die älteste Zeit, deren Daten diese Quelle noch gezeigt werden dürfen. */
  const oldest = (source: string) => now.getTime() - (limits.get(source) ?? Infinity);

  const offerRows = (
    await db
      .select()
      .from(offers)
      .where(and(eq(offers.country, COUNTRY), inArray(offers.partSlug, slugs)))
  ).filter((row) => Date.parse(row.observedAt) >= oldest(row.source));
  const byPart = groupBy(offerRows, (row) => row.partSlug);
  // Beispieldaten beziehen sich auf einen festen Zeitpunkt, sonst wären sie sofort veraltet.
  const ratingTime = (rows: typeof offerRows) => (rows.every((row) => row.source === "seed") ? DEMO_NOW : now);

  const starts = [...byPart.values()].flatMap((rows) => {
    const today = dayOf(ratingTime(rows));
    return rows.map((row) => historyStart(today, row.saleStartsOn));
  });
  const historyRows = starts.length
    ? await db
        .select({
          offerId: priceHistory.offerId,
          source: priceHistory.source,
          day: priceHistory.day,
          priceRappen: priceHistory.priceRappen,
          shippingRappen: priceHistory.shippingRappen,
          state: priceHistory.state,
        })
        .from(priceHistory)
        // Ein Angebot bekommt nur den Verlauf seiner eigenen Quelle.
        .innerJoin(offers, and(eq(priceHistory.offerId, offers.id), eq(priceHistory.source, offers.source)))
        .where(and(inArray(offers.partSlug, slugs), gte(priceHistory.day, starts.sort()[0]!)))
        .orderBy(asc(priceHistory.day))
    : [];
  const histories = new Map<string, HistoryPoint[]>();
  for (const { offerId, source, ...point } of historyRows) {
    const limit = limits.get(source);
    if (limit !== undefined && point.day <= dayOf(new Date(now.getTime() - limit))) continue;
    const list = histories.get(offerId);
    if (list) list.push(point);
    else histories.set(offerId, [point]);
  }

  return selected.map((part) => {
    const rows = byPart.get(part.slug) ?? [];
    const entries = rows.map(({ removedAt, ...row }): PartOffer => ({
      offer: { ...row, observedAt: new Date(row.observedAt).toISOString() },
      history: histories.get(row.id) ?? [],
      removed: removedAt !== null,
    }));
    const { offers: rated, cheapestOfferId, history } = rateEntry(entries, ratingTime(rows));
    const validUntil = ratingValidUntil(
      entries.map(({ offer }) => offer),
      now,
      limits,
    );
    return { entry: { part, offers: rated, cheapestOfferId }, history, validUntil };
  });
}

/** Bewertungen der Teile, so lange wiederverwendet, wie sie sich nicht ändern können. */
async function ratingsOf(store: Store, selected: Part[]): Promise<Rated[]> {
  const now = new Date();
  const outdated = selected.filter((part) => (store.ratings.get(part.slug)?.validUntil ?? 0) <= now.getTime());
  if (outdated.length) {
    for (const rated of await computeRatings(outdated, now)) store.ratings.set(rated.entry.part.slug, rated);
  }
  return selected.map((part) => store.ratings.get(part.slug)!);
}

export async function getCatalog(): Promise<Catalog> {
  const store = await getStore();
  const rated = await ratingsOf(store, store.parts);
  return { entries: rated.map(({ entry }) => entry), shops: store.shops, branches: store.branches };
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
  const selected = store.parts.filter((part) => categories.includes(part.category) || slugs.includes(part.slug));
  return (await ratingsOf(store, selected)).map(({ entry }) => entry);
}

export async function getPartDetail(
  slug: string,
): Promise<{ entry: CatalogEntry; history: PartHistory; shops: Shop[]; branches: Branch[] } | null> {
  const store = await getStore();
  const part = store.parts.find((candidate) => candidate.slug === slug);
  if (!part) return null;
  const [{ entry, history }] = (await ratingsOf(store, [part])) as [Rated];
  return { entry, history, shops: store.shops, branches: store.branches };
}

export async function getPostalCodes(): Promise<PostalCode[]> {
  return (await getStore()).postalCodes;
}
