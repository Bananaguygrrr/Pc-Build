import { and, eq, getTableColumns, isNull, lt, lte, sql, type SQL } from "drizzle-orm";
import type { PgColumn, PgTable } from "drizzle-orm/pg-core";
import { z } from "zod";
import postalCodeData from "@/data/postal-codes.json";
import { seed } from "@/data/seed";
import { seedAdapter } from "@/data/seed/adapter";
import type { NormalizedOffer, PriceAdapter, PriceSource } from "@/domain/price-adapter";
import { isDeliverable } from "@/domain/pricing";
import { dayOf } from "@/domain/pricing/series";
import type { HistoryPoint, Offer } from "@/domain/types";
import type { Db } from "./client";
import { countries, offers, parts, postalCodes, priceHistory, shops, storeBranches } from "./schema";

const COUNTRY = "CH";
// PostgreSQL erlaubt höchstens 65535 Parameter pro Befehl.
const BATCH = 1000;
/** CHF 100'000. Was darüber liegt, ist ein Fehler der Quelle. */
const MAX_RAPPEN = 10_000_000;
/** So weit darf die Uhr einer Quelle vorgehen. */
const CLOCK_SKEW_MS = 5 * 60_000;
/** Danach gilt ein Abruf als gescheitert, damit eine hängende Quelle die anderen nicht aufhält. */
const FETCH_TIMEOUT_MS = 60_000;

/**
 * Erlaubte Preisquellen. Leer, bis für eine ein Feed oder eine Partnerschaft vorliegt:
 * Ohne `permission: "granted"` wird nichts abgerufen, Shops werden nicht ausgelesen.
 */
export const liveAdapters: PriceAdapter<unknown>[] = [];

type HistoryRow = typeof priceHistory.$inferInsert;

async function upsert<T extends PgTable>(db: Db, table: T, rows: T["$inferInsert"][], target: PgColumn[]) {
  const set: Record<string, SQL> = {};
  for (const [key, column] of Object.entries(getTableColumns(table))) {
    if (!target.includes(column)) set[key] = sql`excluded.${sql.identifier(column.name)}`;
  }
  for (let start = 0; start < rows.length; start += BATCH) {
    await db
      .insert(table)
      .values(rows.slice(start, start + BATCH))
      .onConflictDoUpdate({ target, set: set as object });
  }
}

/** Speichert die Lieferung einer Quelle. Was darin fehlt, gilt als entfernt; liefert dessen Anzahl. */
async function replaceOffers(tx: Db, source: string, rows: Offer[], history: HistoryRow[], now: Date) {
  const listed = await tx
    .update(offers)
    .set({ removedAt: now.toISOString() })
    .where(and(eq(offers.source, source), isNull(offers.removedAt)))
    .returning({ id: offers.id });
  await upsert(
    tx,
    offers,
    rows.map((row) => ({ ...row, removedAt: null })),
    [offers.id],
  );
  await upsert(tx, priceHistory, history, [priceHistory.offerId, priceHistory.source, priceHistory.day]);
  const delivered = new Set(rows.map((row) => row.id));
  return listed.filter(({ id }) => !delivered.has(id)).length;
}

/**
 * Übernimmt Stammdaten, Postleitzahlen und die Beispielangebote samt simuliertem Verlauf.
 * Erneutes Ausführen aktualisiert, ohne zu duplizieren.
 */
export async function seedDatabase(db: Db, now = new Date()): Promise<{ offers: number; historyPoints: number }> {
  const fetched = (await seedAdapter.fetch(COUNTRY)).map((row) => seedAdapter.normalize(row));
  const history = fetched.flatMap(({ offer, history }) =>
    history.map((point) => ({ offerId: offer.id, source: offer.source, ...point })),
  );

  await db.transaction(async (tx) => {
    await upsert(tx, countries, seed.countries, [countries.code]);
    await upsert(
      tx,
      parts,
      seed.parts.map(({ dimensions, ...part }) => ({ ...part, ...dimensions })),
      [parts.slug],
    );
    await upsert(tx, shops, seed.shops, [shops.id]);
    await upsert(tx, storeBranches, seed.branches, [storeBranches.id]);
    await upsert(
      tx,
      postalCodes,
      postalCodeData.map((code) => ({ country: COUNTRY, ...code })),
      [postalCodes.country, postalCodes.zip, postalCodes.city],
    );
    await replaceOffers(
      tx,
      seedAdapter.source.id,
      fetched.map(({ offer }) => offer),
      history,
      now,
    );
  });

  return { offers: fetched.length, historyPoints: history.length };
}

interface ImportReport {
  source: string;
  /** Bei `no-valid-data` bleibt der bisherige Bestand der Quelle stehen. */
  status: "ok" | "not-permitted" | "fetch-failed" | "no-valid-data" | "write-failed";
  offers: number;
  historyPoints: number;
  /** Übersprungene Angebote und Verlaufstage. */
  invalid: number;
  /** Nicht mehr gelieferte Angebote. */
  removed: number;
  /** Wegen der Cache-Frist gelöschte Angebote und Verlaufstage. */
  expired: number;
}

interface Known {
  parts: Set<string>;
  shops: Set<string>;
}

const rappen = z.int().nonnegative().max(MAX_RAPPEN);
const shortText = (max: number) =>
  z
    .string()
    .max(max)
    .transform((value) => value.trim() || null)
    .nullable();

/** Nur `https` ohne Zugangsdaten in der Adresse. */
function isShopUrl(value: string): boolean {
  if (!value.startsWith("https://") || !URL.canParse(value)) return false;
  const { username, password } = new URL(value);
  return !username && !password;
}

/** Die Ausgabe eines Adapters ist externe Eingabe. */
function offerSchema(source: string, known: Known, now: Date) {
  return z.object({
    id: z.string().min(1).max(200),
    partSlug: z.string().refine((slug) => known.parts.has(slug)),
    shopId: z.string().refine((id) => known.shops.has(id)),
    country: z.literal(COUNTRY),
    currency: z.literal("CHF"),
    priceRappen: rappen.positive(),
    shippingRappen: rappen.nullable(),
    availability: z.enum(["in_stock", "orderable", "unknown", "unavailable"]),
    deliveryNote: shortText(500),
    seller: shortText(200),
    pickup: z.boolean().nullable(),
    strikePriceRappen: rappen.positive().nullable(),
    saleStartsOn: z.iso.date().nullable(),
    url: z.string().max(2000).refine(isShopUrl),
    affiliate: z.boolean(),
    source: z.literal(source),
    observedAt: z.iso
      .datetime({ offset: true })
      .refine((value) => Date.parse(value) <= now.getTime() + CLOCK_SKEW_MS)
      .transform((value) => new Date(value).toISOString()),
  }) satisfies z.ZodType<Offer>;
}

function pointSchema(today: string) {
  return z
    .object({
      day: z.iso.date().refine((day) => day <= today),
      priceRappen: rappen.positive().nullable(),
      shippingRappen: rappen.nullable(),
      state: z.enum(["available", "unavailable", "missing"]),
    })
    .refine((point) => point.state !== "available" || point.priceRappen !== null) satisfies z.ZodType<HistoryPoint>;
}

/** Der abgerufene Preis selbst, als Verlaufstag: So entsteht bei echten Quellen mit der Zeit ein Verlauf. */
function observation(offer: Offer): HistoryPoint {
  const available = isDeliverable(offer);
  return {
    day: dayOf(new Date(offer.observedAt)),
    priceRappen: available ? offer.priceRappen : null,
    shippingRappen: available ? offer.shippingRappen : null,
    state: available ? "available" : offer.availability === "unavailable" ? "unavailable" : "missing",
  };
}

/** Prüft die Lieferung und bereitet sie zum Speichern vor. */
function validate(adapter: PriceAdapter<unknown>, raw: unknown[], known: Known, now: Date) {
  const { id: source } = adapter.source;
  const offerShape = offerSchema(source, known, now);
  const pointShape = pointSchema(dayOf(now));
  const rows = new Map<string, Offer>();
  const history: HistoryRow[] = [];
  let invalid = 0;

  for (const item of raw) {
    let normalized: NormalizedOffer;
    try {
      normalized = adapter.normalize(item);
    } catch {
      invalid++;
      continue;
    }
    const parsed = offerShape.safeParse(normalized?.offer);
    // Die Kennung der Quelle davor, damit keine Quelle Angebote einer anderen überschreibt.
    const offer = parsed.success ? { ...parsed.data, id: `${source}:${parsed.data.id}` } : null;
    if (!offer || rows.has(offer.id) || !Array.isArray(normalized.history)) {
      invalid++;
      continue;
    }
    rows.set(offer.id, offer);

    const days = new Map<string, HistoryPoint>();
    for (const entry of normalized.history) {
      const point = pointShape.safeParse(entry);
      if (point.success) days.set(point.data.day, point.data);
      else invalid++;
    }
    const current = observation(offer);
    if (!days.has(current.day)) days.set(current.day, current);
    for (const point of days.values()) history.push({ offerId: offer.id, source, ...point });
  }
  return { rows: [...rows.values()], history, invalid };
}

function withTimeout<T>(work: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("Zeitüberschreitung beim Abruf.")), FETCH_TIMEOUT_MS);
  });
  return Promise.race([work, timeout]).finally(() => clearTimeout(timer));
}

async function store(db: Db, adapter: PriceAdapter<unknown>, known: Known, now: Date, report: ImportReport) {
  let raw: unknown[];
  try {
    raw = await withTimeout(adapter.fetch(COUNTRY));
    if (!Array.isArray(raw)) throw new TypeError("Die Quelle liefert keine Liste.");
  } catch (error) {
    console.error(`Import ${report.source}: Abruf fehlgeschlagen.`, error);
    report.status = "fetch-failed";
    return;
  }

  const { rows, history, invalid } = validate(adapter, raw, known, now);
  report.invalid = invalid;
  // Eine leere oder unbrauchbare Lieferung ist eher ein Fehler als ein ausverkaufter Markt.
  if (rows.length === 0) {
    report.status = "no-valid-data";
    return;
  }
  report.removed = await db.transaction((tx) => replaceOffers(tx, report.source, rows, history, now));
  report.status = "ok";
  report.offers = rows.length;
  report.historyPoints = history.length;
}

/** Löscht Daten der Quelle, die älter sind als die erlaubte Frist. */
function expire(db: Db, source: PriceSource["id"], hours: number, now: Date): Promise<number> {
  const cutoff = new Date(now.getTime() - hours * 3_600_000);
  return db.transaction(async (tx) => {
    const goneOffers = await tx
      .delete(offers)
      .where(and(eq(offers.source, source), lt(offers.observedAt, cutoff.toISOString())))
      .returning({ id: offers.id });
    // Auch der Tag der Grenze fällt weg, er ist zum Teil älter.
    const goneDays = await tx
      .delete(priceHistory)
      .where(and(eq(priceHistory.source, source), lte(priceHistory.day, dayOf(cutoff))))
      .returning({ day: priceHistory.day });
    return goneOffers.length + goneDays.length;
  });
}

async function importSource(db: Db, adapter: PriceAdapter<unknown>, known: Known, now: Date): Promise<ImportReport> {
  const { id, permission, cacheLimitHours } = adapter.source;
  const report: ImportReport = {
    source: id,
    status: "not-permitted",
    offers: 0,
    historyPoints: 0,
    invalid: 0,
    removed: 0,
    expired: 0,
  };
  try {
    if (permission === "granted") await store(db, adapter, known, now, report);
  } catch (error) {
    console.error(`Import ${id}: Speichern fehlgeschlagen.`, error);
    report.status = "write-failed";
  }
  // Die Frist gilt auch dann, wenn der Abruf scheitert oder die Erlaubnis weggefallen ist.
  try {
    if (cacheLimitHours !== null) report.expired = await expire(db, id, cacheLimitHours, now);
  } catch (error) {
    console.error(`Import ${id}: Löschen abgelaufener Daten fehlgeschlagen.`, error);
    report.status = "write-failed";
  }
  return report;
}

/**
 * Ruft die erlaubten Preisquellen ab, jede in eigener Transaktion, damit ein Fehler die anderen nicht
 * aufhält. Der Bericht enthält keine Fehlertexte, sie könnten Zugangsdaten nennen.
 */
export async function runImport(db: Db, adapters = liveAdapters, now = new Date()): Promise<ImportReport[]> {
  const [partRows, shopRows] = await Promise.all([
    db.select({ slug: parts.slug }).from(parts),
    db.select({ id: shops.id }).from(shops).where(eq(shops.country, COUNTRY)),
  ]);
  const known = { parts: new Set(partRows.map((r) => r.slug)), shops: new Set(shopRows.map((r) => r.id)) };

  const reports: ImportReport[] = [];
  for (const adapter of adapters) reports.push(await importSource(db, adapter, known, now));
  return reports;
}
