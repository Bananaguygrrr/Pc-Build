import { describe, expect, it } from "vitest";
import { ratingTexts } from "@/i18n/de/pricing";
import type { NormalizedOffer } from "../price-adapter";
import type { HistoryPoint, Offer } from "../types";
import { historyStart, rateEntry, type PartOffer } from ".";
import { addDays } from "./series";

const now = new Date("2026-12-30T11:00:00Z");
const today = "2026-12-30";

/** Verlauf mit den angegebenen Preisen, der letzte Wert ist gestern. */
function days(prices: (number | null)[], shipping: number | null = 0): HistoryPoint[] {
  return prices.map((price, i) => ({
    day: addDays(today, i - prices.length),
    priceRappen: price,
    shippingRappen: shipping,
    state: price === null ? "missing" : "available",
  }));
}

const flat = (price: number, count = 90) => days(Array<number>(count).fill(price));

function entry(
  price: number,
  history: HistoryPoint[] = flat(50_000),
  offer: Partial<Offer> = {},
): NormalizedOffer {
  const shopId = offer.shopId ?? "a";
  return {
    offer: {
      id: shopId,
      partSlug: "teil",
      shopId,
      country: "CH",
      currency: "CHF",
      priceRappen: price,
      shippingRappen: 0,
      availability: "in_stock",
      deliveryNote: null,
      seller: null,
      pickup: null,
      strikePriceRappen: null,
      saleStartsOn: null,
      url: "https://example.com",
      affiliate: false,
      source: "seed",
      observedAt: "2026-12-30T06:00:00Z",
      ...offer,
    },
    history,
  };
}

const rate = (...offers: PartOffer[]) => rateEntry(offers, now);
const rating = (...offers: PartOffer[]) =>
  rate(...offers).offers.find((o) => o.shopId === "a")!.rating;

describe("Grundfarbe", () => {
  it.each([
    [47_500, "green"],
    [47_501, "yellow"],
    [54_999, "yellow"],
    [55_000, "red"],
    [25_000, "green"],
    [24_999, "gray"],
  ])("Preis %i bei Referenz 500 Franken ist %s", (price, color) => {
    expect(rating(entry(price)).color).toBe(color);
  });

  it("verlangt neben dem Prozentsatz auch CHF 2", () => {
    expect(rating(entry(1850, flat(2000))).color).toBe("yellow");
    expect(rating(entry(2150, flat(2000))).color).toBe("yellow");
  });

  it("nimmt den tieferen der Mediane über 30 und 90 Tage", () => {
    const risen = days([...Array<number>(60).fill(50_000), ...Array<number>(30).fill(60_000)]);
    expect(rating(entry(55_000, risen)).color).toBe("red");
    const fallen = days([...Array<number>(60).fill(50_000), ...Array<number>(30).fill(40_000)]);
    expect(rating(entry(40_000, fallen)).color).toBe("yellow");
  });

  it("lässt den heutigen Tag aus der Referenz", () => {
    const history = [...flat(50_000), { ...flat(1)[0]!, day: today }];
    expect(rate(entry(50_000, history)).history.stats30?.min).toBe(50_000);
  });
});

describe("Datenlage", () => {
  it("ist unter 14 Tagen grau, unter 24 vorläufig", () => {
    expect(rating(entry(40_000, flat(50_000, 13)))).toMatchObject({
      color: "gray",
      reason: ratingTexts.shortHistory,
    });
    expect(rating(entry(40_000, flat(50_000, 14)))).toMatchObject({ color: "green", provisional: true });
    expect(rating(entry(40_000, flat(50_000, 23))).provisional).toBe(true);
    expect(rating(entry(40_000, flat(50_000, 24))).provisional).toBe(false);
  });

  it("wertet Preise bis 48 Stunden Alter", () => {
    const at = (observedAt: string) => rating(entry(50_000, flat(50_000), { observedAt }));
    expect(at("2026-12-28T11:00:00Z").color).toBe("yellow");
    expect(at("2026-12-28T10:59:59Z").reason).toBe(ratingTexts.stale);
  });

  it("bewertet nicht lieferbare und ungültige Preise nicht", () => {
    expect(rating(entry(50_000, flat(50_000), { availability: "unavailable" })).color).toBe("gray");
    expect(rating(entry(0)).color).toBe("gray");
  });

  it("bewertet ohne Versandangabe gegen die Artikelpreise", () => {
    const history = days(Array<number>(30).fill(50_000), 1_000);
    const result = rating(entry(47_000, history, { shippingRappen: null }));
    expect(result.color).toBe("green");
    expect(result.reason).toContain(ratingTexts.itemPriceOnly);
  });

  it("füllt Lücken im Verlauf nicht auf", () => {
    const { history } = rate(entry(50_000, days([50_000, null, 48_000])));
    expect(history.days.map((d) => d.totalRappen)).toEqual([50_000, null, 48_000]);
    expect(history.stats30?.validDays).toBe(2);
    expect(history.simulated).toBe(true);
  });
});

describe("Marktvergleich", () => {
  const other = (price: number) => entry(price, [], { shopId: "b" });

  it("stuft Grün auf Gelb ab", () => {
    expect(rating(entry(47_000), other(44_000)).color).toBe("yellow");
    expect(rating(entry(47_000), other(46_000)).color).toBe("green");
  });

  it("ist rot, wenn ein anderer Händler viel günstiger ist", () => {
    expect(rating(entry(50_000), other(42_000))).toMatchObject({
      color: "red",
      reason: ratingTexts.cheaperElsewhere("CHF 80.00"),
    });
  });

  it("ignoriert Preisfehler anderer Händler", () => {
    expect(rating(entry(50_000), other(10_000)).color).toBe("yellow");
  });
});

describe("Fake-Rabatt", () => {
  const raised = [...Array<number>(30).fill(50_000), ...Array<number>(5).fill(60_000)];
  const sale = (price: number, saleDays = 0) =>
    entry(price, days([...raised, ...Array<number>(saleDays).fill(price)]), {
      saleStartsOn: addDays(today, -saleDays),
      strikePriceRappen: 60_000,
    });

  it("ist rot, wenn die Aktion kaum unter dem früheren Preis liegt", () => {
    expect(rating(sale(51_000))).toMatchObject({ color: "red", reason: ratingTexts.fakeDiscount });
    expect(rating(sale(49_000)).color).toBe("red");
  });

  it("ist höchstens gelb bei echter Senkung nach Erhöhung", () => {
    expect(rating(sale(45_000))).toMatchObject({ color: "yellow", reason: ratingTexts.smallerDiscount });
  });

  it("behält den Aktionsbeginn bei laufender Aktion", () => {
    expect(rating(sale(50_500, 25)).reason).toBe(ratingTexts.fakeDiscount);
  });

  it("schlägt nicht an ohne Erhöhung", () => {
    const honest = entry(45_000, flat(50_000), { saleStartsOn: today });
    expect(rating(honest).color).toBe("green");
  });
});

describe("Sortierung", () => {
  it("ordnet nach Gesamtpreis, Unbekanntes darunter, nicht Lieferbares zuunterst", () => {
    const result = rate(
      entry(40_000, [], { shopId: "weg", availability: "unavailable" }),
      entry(41_000, [], { shopId: "ohne-versand", shippingRappen: null }),
      entry(42_000, [], { shopId: "offen", availability: "unknown" }),
      entry(49_000, [], { shopId: "versand", shippingRappen: 2_000 }),
      entry(50_000, [], { shopId: "bestellbar", availability: "orderable" }),
    );
    expect(result.offers.map((o) => o.shopId)).toEqual([
      "bestellbar",
      "versand",
      "ohne-versand",
      "offen",
      "weg",
    ]);
    expect(result.cheapestOfferId).toBe("bestellbar");
  });

  it("markiert weder veraltete Angebote noch Preisfehler als günstigstes", () => {
    const result = rate(
      entry(10_000, [], { shopId: "fehler" }),
      entry(45_000, [], { shopId: "alt", observedAt: "2026-12-01T00:00:00Z" }),
      entry(50_000),
      entry(52_000, [], { shopId: "b" }),
    );
    expect(result.cheapestOfferId).toBe("a");
  });
});

describe("Vergleichswert", () => {
  it("nennt den verwendeten Median und seinen Zeitraum", () => {
    const risen = days([...Array<number>(60).fill(50_000), ...Array<number>(30).fill(60_000)]);
    expect(rating(entry(55_000, risen)).reference).toEqual({ rappen: 50_000, days: 90 });
    expect(rating(entry(50_000)).reference).toEqual({ rappen: 50_000, days: 30 });
    // Unter 60 gültigen Tagen zählt nur der Median über 30 Tage.
    const short = days([...Array<number>(25).fill(40_000), ...Array<number>(30).fill(60_000)]);
    expect(rating(entry(55_000, short)).reference).toEqual({ rappen: 60_000, days: 30 });
  });

  it("rundet halbe Rappen", () => {
    const odd = days([...Array<number>(7).fill(1000), ...Array<number>(7).fill(1001)]);
    expect(rating(entry(1000, odd)).reference).toEqual({ rappen: 1001, days: 30 });
  });

  it("bleibt ohne Bezug leer", () => {
    const stale = { observedAt: "2026-12-01T00:00:00Z" };
    expect(rating(entry(50_000, flat(50_000, 13))).reference).toBeNull();
    expect(rating(entry(50_000, flat(50_000), { availability: "unavailable" })).reference).toBeNull();
    expect(rating(entry(50_000, flat(50_000), stale)).reference).toBeNull();
    expect(rating(entry(10_000)).reference).toBeNull();
    expect(rating(entry(0)).reference).toBeNull();
  });

  it("vergleicht ohne Versandangabe mit dem Median der Artikelpreise", () => {
    const history = days(Array<number>(30).fill(50_000), 1_000);
    expect(rating(entry(47_000, history, { shippingRappen: null })).reference).toEqual({ rappen: 50_000, days: 30 });
    expect(rating(entry(47_000, history)).reference).toEqual({ rappen: 51_000, days: 30 });
  });
});

describe("Herkunft und entfernte Angebote", () => {
  const real = (price: number, history: HistoryPoint[]) => entry(price, history, { source: "haendler" });

  it("lässt Beispieldaten weg, sobald eine echte Quelle das Teil führt", () => {
    const result = rate(entry(10_000, flat(20_000), { shopId: "beispiel" }), real(50_000, flat(50_000, 20)));
    expect(result.offers.map((o) => o.source)).toEqual(["haendler"]);
    expect(result.history.stats30).toMatchObject({ min: 50_000, max: 50_000, validDays: 20 });
    expect(result.history.simulated).toBe(false);
  });

  it("listet entfernte Angebote nicht, ihr Verlauf zählt weiter", () => {
    const gone = { ...entry(40_000, flat(40_000), { shopId: "weg" }), removed: true };
    const result = rate(entry(50_000, flat(50_000, 5)), gone);
    expect(result.offers.map((o) => o.shopId)).toEqual(["a"]);
    expect(result.history.stats30?.min).toBe(40_000);
    expect(result.history.simulated).toBe(true);

    const empty = rate(gone);
    expect(empty.offers).toEqual([]);
    expect(empty.cheapestOfferId).toBeNull();
    expect(empty.history.days).toHaveLength(90);
    expect(empty.history.simulated).toBe(true);
  });

  it("nimmt entfernte Angebote aus dem Marktvergleich", () => {
    const gone = { ...entry(30_000, [], { shopId: "b" }), removed: true };
    expect(rating(entry(50_000), gone).color).toBe("yellow");
  });

  it("zeigt auch ohne gelistetes echtes Angebot keine Beispieldaten", () => {
    const result = rate(entry(50_000), { ...real(45_000, flat(45_000)), removed: true });
    expect(result.offers).toEqual([]);
    expect(result.history.stats30?.min).toBe(45_000);
    expect(result.history.simulated).toBe(false);
  });
});

describe("historyStart", () => {
  it("reicht 90 Tage zurück, bei älteren Aktionen weiter", () => {
    expect(historyStart(today, null)).toBe("2026-10-01");
    expect(historyStart(today, "2026-12-23")).toBe("2026-10-01");
    expect(historyStart(today, "2026-10-10")).toBe("2026-08-27");
  });
});
