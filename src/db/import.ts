import { getTableColumns, sql, type SQL } from "drizzle-orm";
import type { PgColumn, PgTable } from "drizzle-orm/pg-core";
import postalCodeData from "@/data/postal-codes.json";
import { seed } from "@/data/seed";
import { seedAdapter } from "@/data/seed/adapter";
import type { NormalizedOffer, PriceAdapter } from "@/domain/price-adapter";
import type { Db } from "./client";
import { countries, offers, parts, postalCodes, priceHistory, shops, storeBranches } from "./schema";

const COUNTRY = "CH";
// PostgreSQL erlaubt höchstens 65535 Parameter pro Befehl.
const BATCH = 1000;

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

async function fetchOffers<Raw>(adapter: PriceAdapter<Raw>): Promise<NormalizedOffer[]> {
  return (await adapter.fetch(COUNTRY)).map((raw) => adapter.normalize(raw));
}

/** Übernimmt Stammdaten und Angebote. Erneutes Ausführen aktualisiert, ohne zu duplizieren. */
export async function runImport(db: Db): Promise<{ offers: number; historyPoints: number }> {
  const fetched = await fetchOffers(seedAdapter);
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
    await upsert(
      tx,
      offers,
      fetched.map(({ offer }) => offer),
      [offers.id],
    );
    await upsert(tx, priceHistory, history, [priceHistory.offerId, priceHistory.source, priceHistory.day]);
  });

  return { offers: fetched.length, historyPoints: history.length };
}
