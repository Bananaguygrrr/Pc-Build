import { describe, expect, it } from "vitest";
import { part } from "@/domain/compatibility/fixtures";
import { buildCsvExport } from "@/domain/export";
import type { Basket, RatedOffer, Shop } from "@/domain/types";
import { exportRows } from "./orders";

const shop: Shop = {
  id: "a",
  name: "Shop A",
  country: "CH",
  deliversTo: ["CH"],
  website: "https://example.com",
  shippingRappen: null,
  freeShippingFromRappen: null,
  dataSource: "test",
};

const offer = (slug: string, shippingRappen: number | null): RatedOffer => ({
  id: slug,
  partSlug: slug,
  shopId: "a",
  country: "CH",
  currency: "CHF",
  priceRappen: 10_000,
  shippingRappen,
  totalRappen: shippingRappen === null ? null : 10_000 + shippingRappen,
  availability: "in_stock",
  deliveryNote: null,
  seller: null,
  pickup: null,
  strikePriceRappen: null,
  saleStartsOn: null,
  url: "https://example.com",
  affiliate: false,
  source: "test",
  observedAt: "2026-12-30T06:00:00Z",
  rating: { color: "yellow", provisional: false, reason: "", asOf: "2026-12-30T06:00:00Z", reference: null },
  buyable: true,
});

const parts = new Map(["ram", "ssd"].map((slug) => [slug, { ...part("ram"), slug }]));
const basket = (shippingRappen: number | null): Basket => ({
  lines: [...parts.keys()].map((slug) => ({ slug, quantity: 1, offer: offer(slug, shippingRappen) })),
  itemsRappen: 20_000,
  shippingRappen,
  totalRappen: shippingRappen === null ? null : 20_000 + shippingRappen,
  missingSlugs: [],
});

describe("exportRows", () => {
  it("setzt den Versand einer Bestellung in ihre erste Zeile", () => {
    expect(exportRows(basket(900), [shop], parts).map((row) => row.shippingRappen)).toEqual([900, 0]);
  });

  it("lässt unbekannten Versand in jeder Zeile leer statt gratis", () => {
    const rows = exportRows(basket(null), [shop], parts);
    expect(rows.map((row) => row.shippingRappen)).toEqual([null, null]);
    expect(buildCsvExport(rows)).not.toContain('"0.00"');
  });
});
