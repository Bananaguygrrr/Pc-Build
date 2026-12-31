import { count, eq, like } from "drizzle-orm";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import type { PriceAdapter, PriceSource } from "@/domain/price-adapter";
import type { HistoryPoint, Offer } from "@/domain/types";
import { connect } from "./client";
import { runImport, seedDatabase } from "./import";
import { offers, postalCodes, priceHistory } from "./schema";

const connection = connect(undefined);
const now = new Date("2026-12-30T12:00:00Z");

afterAll(async () => (await connection).close());
afterEach(() => vi.restoreAllMocks());

const db = async () => (await connection).db;

const offer = (source: string, id: string, extra: Partial<Offer> = {}): Offer => ({
  id,
  partSlug: "amd-ryzen-5-9600x",
  shopId: "brack",
  country: "CH",
  currency: "CHF",
  priceRappen: 20_000,
  shippingRappen: null,
  availability: "in_stock",
  deliveryNote: null,
  seller: null,
  pickup: null,
  strikePriceRappen: null,
  saleStartsOn: null,
  url: "https://example.com/p",
  affiliate: false,
  source,
  observedAt: "2026-12-30T10:00:00Z",
  ...extra,
});

function adapter(
  id: string,
  rows: unknown[] | (() => Promise<unknown[]>),
  source: Partial<PriceSource> = {},
  history: HistoryPoint[] = [],
): PriceAdapter<unknown> {
  return {
    source: { id, permission: "granted", termsUrl: null, cacheLimitHours: null, ...source },
    fetch: async () => (typeof rows === "function" ? rows() : rows),
    normalize: (raw) => {
      if (raw === null) throw new Error("kaputt");
      return { offer: raw as Offer, history };
    },
  };
}

const stored = async (source: string) =>
  (await db()).select().from(offers).where(eq(offers.source, source)).orderBy(offers.id);
const storedDays = async (source: string) =>
  (await db()).select().from(priceHistory).where(eq(priceHistory.source, source)).orderBy(priceHistory.day);

describe("Stammdaten und Beispieldaten", () => {
  it("befüllt eine leere Datenbank und dupliziert beim erneuten Lauf nichts", { timeout: 60_000 }, async () => {
    const database = await db();
    const counts = () =>
      Promise.all(
        [offers, priceHistory, postalCodes].map(async (table) => (await database.select({ n: count() }).from(table))[0]?.n),
      );
    const before = await counts();
    expect(before.every((n) => n! > 0)).toBe(true);
    const result = await seedDatabase(database);
    expect(await counts()).toEqual(before);
    expect([result.offers, result.historyPoints]).toEqual(before.slice(0, 2));
  });

  it("markiert Angebote als entfernt, die in der Preisliste fehlen", { timeout: 60_000 }, async () => {
    const database = await db();
    await database.insert(offers).values(offer("seed", "nicht-mehr-da"));
    await seedDatabase(database, now);
    const [gone] = await database.select().from(offers).where(eq(offers.id, "nicht-mehr-da"));
    expect(new Date(gone!.removedAt!)).toEqual(now);
    expect((await stored("seed")).filter((row) => row.removedAt !== null)).toHaveLength(1);
  });
});

describe("runImport", () => {
  it("ruft nichts ab, solange eine Quelle nicht erlaubt ist", async () => {
    const fetch = vi.fn(async () => []);
    const reports = await runImport(
      await db(),
      [{ ...adapter("unerlaubt", []), source: { id: "unerlaubt", permission: "pending", termsUrl: null, cacheLimitHours: null }, fetch }],
      now,
    );
    expect(fetch).not.toHaveBeenCalled();
    expect(reports).toMatchObject([{ source: "unerlaubt", status: "not-permitted", offers: 0 }]);
  });

  it("speichert nur geprüfte Angebote, mit Quelle in der Kennung", async () => {
    const id = "pruefung";
    const good = offer(id, "gut", { deliveryNote: "  ", seller: " Muster AG " });
    const bad: Partial<Offer>[] = [
      { priceRappen: 0 },
      { priceRappen: 10.5 },
      { currency: "EUR" as "CHF" },
      { country: "DE" },
      { url: "http://example.com" },
      { url: "https://name:geheim@example.com" },
      { url: "javascript:alert(1)" },
      { source: "andere" },
      { partSlug: "gibt-es-nicht" },
      { shopId: "gibt-es-nicht" },
      { observedAt: "gestern" },
      { observedAt: "2027-01-01T00:00:00Z" },
    ];
    const rows = [good, ...bad.map((extra, i) => offer(id, `schlecht-${i}`, extra)), good, null, {}];
    const [report] = await runImport(await db(), [adapter(id, rows)], now);

    expect(report).toMatchObject({ status: "ok", offers: 1, invalid: bad.length + 3, removed: 0 });
    expect(await stored(id)).toMatchObject([
      { id: "pruefung:gut", deliveryNote: null, seller: "Muster AG", removedAt: null },
    ]);
  });

  it("hält den abgerufenen Preis als Verlaufstag fest und prüft gelieferte Tage", async () => {
    const id = "verlauf";
    const day = (day: string, extra: Partial<HistoryPoint> = {}): HistoryPoint => ({
      day,
      priceRappen: 21_000,
      shippingRappen: 0,
      state: "available",
      ...extra,
    });
    const history = [day("2026-12-28"), day("2026-12-31"), day("2026-12-29", { priceRappen: null })];
    const [report] = await runImport(await db(), [adapter(id, [offer(id, "a")], {}, history)], now);

    expect(report).toMatchObject({ status: "ok", historyPoints: 2, invalid: 2 });
    expect(await storedDays(id)).toMatchObject([
      { offerId: "verlauf:a", day: "2026-12-28", priceRappen: 21_000 },
      { offerId: "verlauf:a", day: "2026-12-30", priceRappen: 20_000, shippingRappen: null, state: "available" },
    ]);
  });

  it("markiert fehlende Angebote als entfernt und holt zurückgekehrte zurück", async () => {
    const id = "wechsel";
    const run = (...ids: string[]) =>
      db().then((database) => runImport(database, [adapter(id, ids.map((offerId) => offer(id, offerId)))], now));
    const removed = async () => (await stored(id)).map((row) => [row.id, row.removedAt !== null]);

    await run("a", "b");
    expect((await run("a"))[0]).toMatchObject({ offers: 1, removed: 1 });
    expect(await removed()).toEqual([
      ["wechsel:a", false],
      ["wechsel:b", true],
    ]);
    // Der Verlauf des entfernten Angebots bleibt.
    expect((await storedDays(id)).some((row) => row.offerId === "wechsel:b")).toBe(true);
    expect((await run("b"))[0]).toMatchObject({ removed: 1 });
    expect(await removed()).toEqual([
      ["wechsel:a", true],
      ["wechsel:b", false],
    ]);
  });

  it("behält den Bestand, wenn eine Quelle nichts Brauchbares liefert", async () => {
    const id = "leer";
    const database = await db();
    await runImport(database, [adapter(id, [offer(id, "a")])], now);
    for (const rows of [[], [offer(id, "a", { priceRappen: -1 })]]) {
      const [report] = await runImport(database, [adapter(id, rows)], now);
      expect(report).toMatchObject({ status: "no-valid-data", removed: 0 });
    }
    expect((await stored(id))[0]?.removedAt).toBeNull();
  });

  it("läuft nach einem fehlerhaften Adapter weiter und nennt keine Fehlertexte", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const failing = adapter("defekt", async () => {
      throw new Error("Schlüssel abc123 abgelehnt");
    });
    const reports = await runImport(await db(), [failing, adapter("danach", [offer("danach", "a")])], now);
    expect(reports.map((report) => report.status)).toEqual(["fetch-failed", "ok"]);
    expect(JSON.stringify(reports)).not.toContain("abc123");
    expect(log).toHaveBeenCalled();
  });

  it("bricht einen hängenden Abruf ab und macht weiter", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const database = await db();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      const hanging = adapter("haengt", () => new Promise<never>(() => {}));
      const run = runImport(database, [hanging, adapter("nach-haengen", [offer("nach-haengen", "a")])], now);
      await vi.advanceTimersByTimeAsync(60_000);
      expect((await run).map((report) => report.status)).toEqual(["fetch-failed", "ok"]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("löscht Daten jenseits der Cache-Frist, auch wenn der Abruf scheitert", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const id = "frist";
    const database = await db();
    const history: HistoryPoint[] = [{ day: "2026-12-20", priceRappen: 20_000, shippingRappen: 0, state: "available" }];
    const rows = [offer(id, "alt", { observedAt: "2026-12-29T11:00:00Z" }), offer(id, "neu")];
    await runImport(database, [adapter(id, rows, {}, history)], now);
    expect(await storedDays(id)).toHaveLength(4);

    const offline = adapter(id, () => Promise.reject(new Error("offline")), { cacheLimitHours: 24 });
    const [report] = await runImport(database, [offline], now);

    expect(report).toMatchObject({ status: "fetch-failed" });
    expect((await stored(id)).map((row) => row.id)).toEqual(["frist:neu"]);
    expect((await storedDays(id)).map((row) => row.day)).toEqual(["2026-12-30"]);
    expect(report!.expired).toBeGreaterThan(0);
  });

  it("lässt die Beispielangebote unangetastet", async () => {
    const database = await db();
    const seeded = await database.select({ n: count() }).from(offers).where(like(offers.source, "seed"));
    await runImport(database, [], now);
    expect(await database.select({ n: count() }).from(offers).where(like(offers.source, "seed"))).toEqual(seeded);
  });
});
