import { describe, expect, it } from "vitest";
import { calculateBuild } from "./build-totals";
import type { RatedOffer, Shop } from "./types";

const shop = (id: string, freeShippingFromRappen: number | null = null): Shop => ({
  id,
  name: id,
  country: "CH",
  deliversTo: ["CH"],
  website: "https://example.com",
  shippingRappen: 900,
  freeShippingFromRappen,
  dataSource: "seed",
});

function offer(
  shopId: string,
  priceRappen: number,
  shippingRappen: number | null = 900,
  availability: RatedOffer["availability"] = "in_stock",
): RatedOffer {
  return {
    id: `${shopId}-${priceRappen}`,
    partSlug: "teil",
    shopId,
    country: "CH",
    currency: "CHF",
    priceRappen,
    shippingRappen,
    totalRappen: shippingRappen === null ? null : priceRappen + shippingRappen,
    availability,
    deliveryNote: null,
    seller: null,
    pickup: null,
    strikePriceRappen: null,
    saleStartsOn: null,
    url: "https://example.com",
    affiliate: false,
    source: "seed",
    observedAt: "2026-12-30T06:00:00Z",
    rating: { color: "yellow", provisional: false, reason: "", asOf: "2026-12-30T06:00:00Z", reference: null },
    buyable: availability === "in_stock" || availability === "orderable",
  };
}

const line = (slug: string, offers: RatedOffer[], quantity = 1) => ({ slug, quantity, offers });
const shops = [shop("a"), shop("b")];

describe("günstigste Mischung", () => {
  it("bündelt, wenn das den Versand mehr als aufwiegt", () => {
    const { cheapestMix } = calculateBuild(
      [
        line("x", [offer("a", 10_000), offer("b", 9_800)]),
        line("y", [offer("a", 5_000), offer("b", 5_500)]),
      ],
      shops,
      null,
    );
    expect(cheapestMix).toMatchObject({ itemsRappen: 15_000, shippingRappen: 900, totalRappen: 15_900 });
  });

  it("erreicht die Freigrenze auch mit einem teureren Angebot", () => {
    const { cheapestMix } = calculateBuild(
      [
        line("x", [offer("a", 4_000)]),
        line("y", [offer("a", 1_500), offer("b", 1_200)]),
        line("z", [offer("b", 3_000)]),
      ],
      [shop("a", 5_000), shop("b")],
      null,
    );
    expect(cheapestMix.lines.map((l) => l.offer?.shopId)).toEqual(["a", "a", "b"]);
    expect(cheapestMix.totalRappen).toBe(9_400);
  });

  it("rechnet Mengen und meldet Teile ohne lieferbares Angebot", () => {
    const { cheapestMix } = calculateBuild(
      [line("x", [offer("a", 3_000)], 2), line("y", [offer("a", 1_000, 900, "unavailable")])],
      shops,
      null,
    );
    expect(cheapestMix).toMatchObject({ totalRappen: 6_900, missingSlugs: ["y"] });
  });

  it("lässt die Summe bei unbekanntem Versand unbekannt", () => {
    const { cheapestMix } = calculateBuild([line("x", [offer("a", 3_000, null)])], shops, null);
    expect(cheapestMix).toMatchObject({ itemsRappen: 3_000, shippingRappen: null, totalRappen: null });
  });

  it("zieht ein Angebot mit bekanntem Versand vor", () => {
    const { cheapestMix } = calculateBuild(
      [line("x", [offer("a", 3_000, null), offer("b", 3_500)])],
      shops,
      null,
    );
    expect(cheapestMix.totalRappen).toBe(4_400);
  });

  it("bleibt bei vielen gleichen Preisen schnell", () => {
    const many = ["a", "b", "c", "d", "e", "f", "g"];
    const lines = Array.from({ length: 10 }, (_, i) =>
      line(`p${i}`, many.map((id) => offer(id, 1_000))),
    );
    const { cheapestMix } = calculateBuild(lines, many.map((id) => shop(id)), null);
    expect(cheapestMix.totalRappen).toBe(10_900);
  });
});

describe("Marktplatz", () => {
  const sold = (price: number, shipping: number) => ({ ...offer("a", price, shipping), seller: "Händler" });

  it("verlangt den Versand des Händlers auch über der Freigrenze des Shops", () => {
    const { cheapestMix } = calculateBuild(
      [line("x", [sold(6_000, 800)]), line("y", [offer("a", 7_000, 0)])],
      [shop("a", 5_000)],
      null,
    );
    expect(cheapestMix).toMatchObject({ shippingRappen: 800, totalRappen: 13_800 });
  });
});

describe("Einzelshops", () => {
  it("zeigt vollständige Warenkörbe zuerst", () => {
    const { singleShops } = calculateBuild(
      [line("x", [offer("a", 1_000), offer("b", 2_000)]), line("y", [offer("b", 2_000)])],
      shops,
      null,
    );
    expect(singleShops.map((s) => [s.shopId, s.missingSlugs])).toEqual([
      ["b", []],
      ["a", ["y"]],
    ]);
    expect(singleShops[0]?.totalRappen).toBe(4_900);
  });
});

describe("Lieblingsshop", () => {
  const lines = [
    line("x", [offer("a", 10_500), offer("b", 10_000)]),
    line("y", [offer("a", 5_501), offer("b", 5_000)]),
  ];
  const rule = { shopId: "a", thresholdRappen: 500 };

  it("gilt pro Teil bis zur Schwelle", () => {
    const { preferred } = calculateBuild(lines, shops, rule);
    expect(preferred?.lines.map((l) => l.offer?.shopId)).toEqual(["a", "b"]);
  });

  it("nimmt sonst nur ein Angebot, das mehr als die Schwelle günstiger ist", () => {
    // Die günstigste Mischung kauft x bei b (99.00 + 9.00, mit y gebündelt). Einzeln wäre b teurer als a.
    const threeShops = [shop("a"), shop("b"), shop("c")];
    const { cheapestMix, preferred } = calculateBuild(
      [
        line("x", [offer("c", 10_000, 0), offer("a", 10_600, 0), offer("b", 9_900, 900)]),
        line("y", [offer("b", 5_000, 900), offer("a", 6_300, 0)]),
      ],
      threeShops,
      rule,
    );
    expect(cheapestMix.lines.map((l) => l.offer?.shopId)).toEqual(["b", "b"]);
    expect(preferred?.lines.map((l) => l.offer?.shopId)).toEqual(["c", "a"]);
    expect(preferred?.totalRappen).toBe(16_300);
  });

  it("entfällt ohne Regel", () => {
    expect(calculateBuild(lines, shops, null).preferred).toBeNull();
  });
});
