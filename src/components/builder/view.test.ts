import { describe, expect, it } from "vitest";
import { calculateBuild } from "@/domain/build-totals";
import type { Basket, CatalogEntry, CheckResult, Part, RatedOffer, Shop } from "@/domain/types";
import {
  basketPrice,
  builderView,
  filterSummary,
  missingReason,
  parseBudget,
  priceLabel,
  slotState,
  solutionCategory,
  summarizeStarter,
  surcharge,
  swapCategories,
  variantsOf,
} from "./view";

const shop = (id: string): Shop => ({
  id,
  name: id.toUpperCase(),
  country: "CH",
  deliversTo: ["CH"],
  website: "https://example.com",
  shippingRappen: 900,
  freeShippingFromRappen: null,
  dataSource: "seed",
});

function offer(shopId: string, priceRappen: number, shippingRappen: number | null = 900): RatedOffer {
  return {
    id: `${shopId}-${priceRappen}`,
    partSlug: "teil",
    shopId,
    country: "CH",
    currency: "CHF",
    priceRappen,
    shippingRappen,
    totalRappen: shippingRappen === null ? null : priceRappen + shippingRappen,
    availability: "in_stock",
    deliveryNote: null,
    seller: null,
    pickup: null,
    strikePriceRappen: null,
    saleStartsOn: null,
    url: "https://example.com",
    affiliate: false,
    source: "seed",
    observedAt: "2026-12-30T06:00:00.000Z",
    rating: { color: "yellow", provisional: false, reason: "", asOf: "2026-12-30T06:00:00.000Z", reference: null },
    buyable: true,
  };
}

const basket = (missingSlugs: string[], totalRappen: number | null, itemsRappen = 1000): Basket => ({
  lines: [{ slug: "a", quantity: 1, offer: offer("a", itemsRappen) }],
  itemsRappen,
  shippingRappen: totalRappen === null ? null : totalRappen - itemsRappen,
  totalRappen,
  missingSlugs,
});

const check = (status: CheckResult["status"], categories: CheckResult["categories"], swap?: CheckResult["swap"]) =>
  ({ id: `${status}-${categories.join()}`, status, categories, message: "", swap }) satisfies CheckResult;

describe("Beträge", () => {
  it("kennzeichnet Teilsummen und fehlenden Versand", () => {
    expect(priceLabel(basketPrice(basket([], 1900))!)).toBe("Gesamtpreis");
    expect(priceLabel(basketPrice(basket(["x"], 1900))!)).toBe("Teilsumme");
    expect(priceLabel(basketPrice(basket([], null))!)).toBe("Teile ohne Versand");
    expect(priceLabel(basketPrice(basket(["x"], null))!)).toBe("Teilsumme ohne Versand");
    // Offene Kategorien machen auch eine vollständig angebotene Auswahl zur Teilsumme.
    expect(priceLabel(basketPrice(basket([], 1900), true)!)).toBe("Teilsumme");
    expect(basketPrice({ ...basket(["a"], 0), lines: [{ slug: "a", quantity: 1, offer: null }] })).toBeNull();
  });

  it("vergleicht nur gleichen Inhalt mit bekanntem Versand", () => {
    expect(surcharge(basket([], 2000), basket([], 1500))).toBe(500);
    expect(surcharge(basket(["x"], 100), basket([], 1500))).toBeNull();
    expect(surcharge(basket([], null), basket([], 1500))).toBeNull();
  });

  it("stellt die Lieblingsshop-Variante an den Anfang", () => {
    const shops = [shop("a"), shop("b")];
    const prices = calculateBuild([{ slug: "x", quantity: 1, offers: [offer("a", 1000), offer("b", 1300)] }], shops, {
      shopId: "b",
      thresholdRappen: 500,
    });
    expect(variantsOf(prices, shops, { shopId: "b", thresholdRappen: 500 }).map((variant) => variant.id)).toEqual([
      "preferred",
      "mix",
      "a",
      "b",
    ]);
    expect(variantsOf(prices, shops, null)[0]?.id).toBe("mix");
  });
});

describe("Kategorien", () => {
  const checks = [
    check("incompatible", ["cpu", "motherboard"]),
    check("warning", ["motherboard", "case"]),
    check("unknown", ["ssd"]),
    check("info", ["gpu"]),
  ];

  it("nimmt den schwersten Befund als Zustand", () => {
    expect(slotState("motherboard", true, checks)).toBe("incompatible");
    expect(slotState("case", true, checks)).toBe("warning");
    expect(slotState("ssd", true, checks)).toBe("unknown");
    expect(slotState("gpu", false, checks)).toBe("missing");
    expect(slotState("psu", true, checks)).toBe("selected");
  });

  it("bietet die Lösung bei der ersten Tauschkategorie an", () => {
    expect(solutionCategory(check("incompatible", ["cpu", "motherboard"], ["motherboard"]), new Set())).toBe(
      "motherboard",
    );
    expect(solutionCategory(check("warning", ["gpu", "case"]), new Set(["case"]))).toBe("case");
    expect(solutionCategory(check("warning", ["gpu", "case"]), new Set())).toBe("gpu");
  });

  it("lädt die Kategorien des Builds und der Tauschvorschläge", () => {
    const parts = new Map([["ssd-a", { category: "ssd" } as Part]]);
    const items = [{ slug: "ssd-a", quantity: 1 }];
    expect(swapCategories(items, parts, [check("warning", ["ssd"], ["motherboard", "cpu"])])).toEqual([
      "cpu",
      "motherboard",
      "ssd",
    ]);
  });
});

describe("Zustand der Seite", () => {
  const state = { hydrated: true, shared: false, count: 0, loading: false, failed: false };

  it("unterscheidet leer, laden, Fehler und Build", () => {
    expect(builderView({ ...state, hydrated: false })).toBe("pending");
    expect(builderView({ ...state, hydrated: false, shared: true })).toBe("loading");
    expect(builderView(state)).toBe("empty");
    expect(builderView({ ...state, count: 2, loading: true })).toBe("loading");
    expect(builderView({ ...state, count: 2, failed: true })).toBe("failed");
    expect(builderView({ ...state, count: 2 })).toBe("build");
    expect(builderView({ ...state, shared: true, loading: true })).toBe("loading");
    expect(builderView({ ...state, shared: true })).toBe("empty");
  });

  it("nennt den Grund für ein fehlendes Angebot", () => {
    const sold = offer("a", 100);
    const gone = { ...sold, buyable: false };
    expect(missingReason([sold], [sold], "B")).toBe("Nicht bei B");
    expect(missingReason([sold], [], null)).toBe("Kein Angebot mit diesen Filtern");
    expect(missingReason([gone], [gone], null)).toBe("Derzeit nicht lieferbar");
    expect(missingReason([], [], "B")).toBe("Kein Angebot");
  });
});

describe("Standortzeile und Budget", () => {
  const filters = { pickupWithinKm: 10, deliveryOnly: false, domesticOnly: true };

  it("fasst die wirksamen Filter zusammen", () => {
    const location = { zip: "8001", city: "Zürich", lat: 47.37, lon: 8.54 };
    expect(filterSummary(location, filters)).toBe("8001 Zürich · Abholung bis 10 km · nur Schweizer Shops");
    expect(filterSummary(null, filters)).toBe("Ohne Standort · nur Schweizer Shops");
    expect(filterSummary(null, { pickupWithinKm: null, deliveryOnly: true, domesticOnly: false })).toBe(
      "Ohne Standort · nur Lieferung",
    );
  });

  it("liest das Budget in Rappen", () => {
    expect(parseBudget("1500")).toBe(150_000);
    expect(parseBudget("99.95")).toBe(9995);
    expect(parseBudget("")).toBeNull();
    expect(parseBudget("-5")).toBe(0);
    expect(parseBudget("1e9")).toBe(10_000_000);
    expect(parseBudget("abc")).toBeUndefined();
  });
});

describe("Start-Builds", () => {
  const starter = { id: "s", name: "S", purpose: "Test", items: [{ slug: "a", quantity: 1 }] };
  const entry = (offers: RatedOffer[]) =>
    ({ part: { slug: "a" } as Part, offers, cheapestOfferId: null }) satisfies CatalogEntry;

  it("rechnet mit der Standardregel für den Lieblingsshop", () => {
    const summary = summarizeStarter(
      starter,
      [entry([offer("brack", 10_000, 0), offer("galaxus", 10_400, 0)])],
      [shop("brack"), shop("galaxus")],
    );
    expect(summary.price).toEqual({ rappen: 10_400, partial: false, withShipping: true });
    expect(summary.observedAt).toBe("2026-12-30T06:00:00.000Z");
  });

  it("zeigt fehlende Teile als Teilsumme", () => {
    const build = { ...starter, items: [...starter.items, { slug: "weg", quantity: 1 }] };
    const summary = summarizeStarter(build, [entry([offer("brack", 10_000, 0)])], [shop("brack")]);
    expect(summary.price).toMatchObject({ rappen: 10_000, partial: true });
    expect(summarizeStarter(build, [], [shop("brack")]).price).toBeNull();
  });
});
