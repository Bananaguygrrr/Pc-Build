import { describe, expect, it } from "vitest";
import postalCodes from "@/data/postal-codes.json";
import {
  distanceKm,
  filterOffers,
  findByZip,
  nearestBranch,
  nearestPostalCode,
  normalizeZip,
} from "@/domain/location";
import type { Branch, OfferFilters, RatedOffer, Shop, UserLocation } from "@/domain/types";

const zurich: UserLocation = { zip: "8001", city: "Zürich", lat: 47.3723, lon: 8.5425 };
const bern = { lat: 46.9481, lon: 7.4474 };

const branch = (id: string, shopId: string, lat: number, lon: number, pickup = true): Branch => ({
  id,
  shopId,
  name: id,
  address: "Beispielweg 1",
  zip: "8000",
  city: "Zürich",
  country: "CH",
  lat,
  lon,
  pickup,
});

const branches = [
  branch("near-bern", "a", bern.lat, bern.lon),
  branch("near-zurich", "a", 47.39, 8.52),
  branch("counter-only", "b", 47.373, 8.543, false),
  branch("far-pickup", "b", bern.lat, bern.lon),
];

const shop = (id: string, country: string, deliversTo: string[]): Shop => ({
  id,
  name: id,
  country,
  deliversTo,
  website: "https://example.com",
  shippingRappen: null,
  freeShippingFromRappen: null,
  dataSource: "test",
});

const shops = [shop("a", "CH", ["CH"]), shop("b", "CH", []), shop("c", "DE", ["CH", "DE"])];

const offer = (id: string, shopId: string, pickup: boolean | null): RatedOffer => ({
  id,
  partSlug: "part",
  shopId,
  country: "CH",
  currency: "CHF",
  priceRappen: 10000,
  shippingRappen: 0,
  availability: "in_stock",
  deliveryNote: null,
  seller: null,
  pickup,
  strikePriceRappen: null,
  saleStartsOn: null,
  url: "https://example.com",
  affiliate: false,
  source: "seed",
  observedAt: "2026-12-30T08:00:00Z",
  totalRappen: 10000,
  rating: { color: "gray", provisional: false, reason: "", asOf: "2026-12-30T08:00:00Z", reference: null },
  buyable: true,
});

const offers = [
  offer("a-pickup", "a", true),
  offer("a-unconfirmed", "a", null),
  offer("a-delivery", "a", false),
  offer("b-pickup", "b", true),
  offer("c-pickup", "c", true),
];

const off: OfferFilters = { pickupWithinKm: null, deliveryOnly: false, domesticOnly: false };

const ids = (filters: Partial<OfferFilters>, location: UserLocation | null = zurich) =>
  filterOffers(offers, { ...off, ...filters }, { shops, branches, location, country: "CH" }).map(
    (entry) => entry.id,
  );

describe("normalizeZip", () => {
  it("accepts four digits with spaces or country prefix", () => {
    expect(normalizeZip(" 8001 ")).toBe("8001");
    expect(normalizeZip("CH-3000")).toBe("3000");
  });

  it("rejects everything else", () => {
    for (const input of ["", "800", "80011", "0800", "80a1", "D-80331"]) {
      expect(normalizeZip(input)).toBeNull();
    }
  });
});

describe("postal codes", () => {
  it("lists every place of a zip once", () => {
    expect(findByZip(postalCodes, "1268").map((code) => code.city)).toEqual([
      "Begnins",
      "Burtigny",
    ]);
    expect(findByZip(postalCodes, "9999")).toEqual([]);
    const keys = postalCodes.map((code) => `${code.zip} ${code.city}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("finds the closest centroid", () => {
    expect(nearestPostalCode(postalCodes, 47.3724, 8.5423)?.zip).toBe("8001");
    expect(nearestPostalCode([], 47, 8)).toBeNull();
  });
});

describe("distances", () => {
  it("measures Zürich to Bern as the crow flies", () => {
    expect(distanceKm(zurich, bern)).toBeCloseTo(95, 0);
    expect(distanceKm(zurich, zurich)).toBe(0);
  });

  it("picks the closest branch of a shop", () => {
    expect(nearestBranch(branches, "a", zurich)?.branch.id).toBe("near-zurich");
    expect(nearestBranch(branches, "c", zurich)).toBeNull();
  });
});

describe("filterOffers", () => {
  it("keeps all offers without filters", () => {
    expect(ids({})).toHaveLength(5);
  });

  it("needs a pickup branch in range and drops delivery-only offers", () => {
    expect(ids({ pickupWithinKm: 10 })).toEqual(["a-pickup", "a-unconfirmed"]);
    expect(ids({ pickupWithinKm: 100 })).toEqual(["a-pickup", "a-unconfirmed", "b-pickup"]);
  });

  it("ignores the pickup filter without a location", () => {
    expect(ids({ pickupWithinKm: 10 }, null)).toHaveLength(5);
  });

  it("filters by delivery and shop country", () => {
    expect(ids({ deliveryOnly: true })).toEqual(["a-pickup", "a-unconfirmed", "a-delivery", "c-pickup"]);
    expect(ids({ domesticOnly: true })).toEqual(["a-pickup", "a-unconfirmed", "a-delivery", "b-pickup"]);
  });
});
