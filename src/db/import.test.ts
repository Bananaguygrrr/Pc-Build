import { count } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { connect } from "./client";
import { runImport } from "./import";
import { offers, postalCodes, priceHistory } from "./schema";

const connection = connect(undefined);

afterAll(async () => (await connection).close());

describe("Import", () => {
  it("befüllt eine leere Datenbank und dupliziert beim erneuten Lauf nichts", { timeout: 60_000 }, async () => {
    const { db } = await connection;
    const counts = () =>
      Promise.all(
        [offers, priceHistory, postalCodes].map(async (table) => (await db.select({ n: count() }).from(table))[0]?.n),
      );
    const before = await counts();
    expect(before.every((n) => n! > 0)).toBe(true);
    const result = await runImport(db);
    expect(await counts()).toEqual(before);
    expect([result.offers, result.historyPoints]).toEqual(before.slice(0, 2));
  });
});
