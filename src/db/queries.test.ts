import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PriceAdapter } from "@/domain/price-adapter";
import type { Offer } from "@/domain/types";
import { getDb } from "./client";
import { liveAdapters, runImport } from "./import";
import { getCatalog, getEntries, getPartDetail, getPostalCodes, invalidateStore } from "./queries";

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: async () => {} }));

const now = new Date("2026-12-30T12:00:00Z");

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(now);
});
afterEach(() => {
  vi.useRealTimers();
  liveAdapters.length = 0;
});

const slug = "amd-ryzen-5-9600x";
const entryOf = async (part = slug) => (await getEntries({ slugs: [part] }))[0]!;

const offer = (source: string, extra: Partial<Offer> = {}): Offer => ({
  id: "a",
  partSlug: slug,
  shopId: "brack",
  country: "CH",
  currency: "CHF",
  priceRappen: 20_000,
  shippingRappen: 0,
  availability: "in_stock",
  deliveryNote: null,
  seller: null,
  pickup: null,
  strikePriceRappen: null,
  saleStartsOn: null,
  url: "https://example.com/p",
  affiliate: false,
  source,
  observedAt: "2026-12-30T11:00:00Z",
  ...extra,
});

function source(id: string, offers: Offer[], cacheLimitHours: number | null = null): PriceAdapter<unknown> {
  return {
    source: { id, permission: "granted", termsUrl: null, cacheLimitHours },
    fetch: async () => offers,
    normalize: (raw) => ({ offer: raw as Offer, history: [] }),
  };
}

describe("Abfragen", () => {
  it("liefert bewertete Angebote mit Verlauf aus der Datenbank", { timeout: 60_000 }, async () => {
    const catalog = await getCatalog();
    const entry = catalog.entries.find((candidate) => candidate.cheapestOfferId !== null)!;
    const detail = await getPartDetail(entry.part.slug);
    expect(detail?.entry).toEqual(entry);
    expect(detail?.history.simulated).toBe(true);
    expect(detail?.history.days.length).toBeGreaterThan(30);
    expect(entry.offers[0]?.observedAt).toMatch(/^2026-12-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/);
    expect(entry.offers[0]).not.toHaveProperty("removedAt");
    expect(await getPartDetail("gibt-es-nicht")).toBeNull();
    expect((await getPostalCodes()).length).toBeGreaterThan(3000);
  });

  it("verwendet Bewertungen wieder, bis sie sich ändern können", async () => {
    const first = await entryOf();
    expect(await entryOf()).toBe(first);
    vi.setSystemTime(now.getTime() + 5 * 60_000);
    const later = await entryOf();
    expect(later).not.toBe(first);
    expect(later).toEqual(first);
    invalidateStore();
    expect(await entryOf()).not.toBe(later);
  });

  it("zeigt nur noch die echte Quelle, ohne simulierten Verlauf", async () => {
    const part = "amd-ryzen-7-7800x3d";
    await runImport(await getDb(), [source("echt", [offer("echt", { partSlug: part })])], now);
    invalidateStore();

    const detail = await getPartDetail(part);
    expect(detail?.entry.offers).toMatchObject([{ id: "echt:a", source: "echt", buyable: true }]);
    expect(detail?.history.simulated).toBe(false);
    expect(detail?.history.stats30).toBeNull();
  });

  it("zeigt nichts, was über der Cache-Frist liegt", async () => {
    const part = "intel-core-ultra-7-265k";
    const limited = source("befristet", [offer("befristet", { partSlug: part })], 24);
    liveAdapters.push(limited);
    await runImport(await getDb(), liveAdapters, now);
    invalidateStore();
    expect((await entryOf(part)).offers.map((o) => o.source)).toEqual(["befristet"]);

    // Ohne neuen Abruf läuft das Angebot nach 24 Stunden ab, die Beispielangebote erscheinen wieder.
    vi.setSystemTime(Date.parse("2026-12-31T11:00:01Z"));
    expect((await entryOf(part)).offers.every((o) => o.source === "seed")).toBe(true);
  });
});
