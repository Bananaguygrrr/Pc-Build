import { describe, expect, it } from "vitest";
import { DEMO_NOW, DEMO_SHOP } from "@/config/pricing";
import { specRows } from "@/components/shared/specs";
import { starterBuilds } from "@/data/starter-builds";
import { calculateBuild } from "@/domain/build-totals";
import { checkCompatibility, overallStatus } from "@/domain/compatibility";
import { rateEntry } from "@/domain/pricing";
import { CATEGORIES, OPTIONAL_CATEGORIES } from "@/domain/types";
import { seedOffers as offers } from "./offers";
import { parts } from "./parts";
import { shops } from "./shops";

const rated = parts.flatMap((part) =>
  rateEntry(
    offers.filter((entry) => entry.offer.partSlug === part.slug),
    DEMO_NOW,
  ).offers,
);

function offerOf(id: string) {
  return rated.find((offer) => offer.id === id);
}

function build(slugs: string[]) {
  return slugs.map((slug) => ({ part: parts.find((part) => part.slug === slug)!, quantity: 1 }));
}

describe("Seed aus der Preisliste", () => {
  it("hat eindeutige Schlüssel und gültige Bezüge", () => {
    const slugs = parts.map((part) => part.slug);
    const shopIds = shops.map((shop) => shop.id);
    const offerIds = offers.map((entry) => entry.offer.id);

    expect(new Set(slugs).size).toBe(slugs.length);
    expect(new Set(offerIds).size).toBe(offerIds.length);
    expect(new Set(shopIds).size).toBe(shopIds.length);
    for (const { offer } of offers) {
      expect(slugs).toContain(offer.partSlug);
      expect(shopIds).toContain(offer.shopId);
    }
  });

  /** Teile ohne Eintrag in der Preisliste. Für sie gibt es keine Angebote, erfunden wird nichts. */
  const unpriced = new Set([
    "gigabyte-b850-aorus-elite-wifi7",
    "klevv-fit-v-ddr5-6000-2x16gb",
    "sapphire-pulse-radeon-rx-9070-xt-16gb",
    "be-quiet-light-base-500-black",
    "be-quiet-silent-loop-3-360mm",
    "be-quiet-pure-wings-3-120mm-pwm",
    "be-quiet-silent-wings-4-120mm-pwm",
    "be-quiet-light-wings-lx-120mm-pwm",
    "be-quiet-pure-wings-3-140mm-pwm",
  ]);
  const hasOffer = (slug: string) => offers.some((entry) => entry.offer.partSlug === slug);

  it("enthält die 32 Teile der Preisliste, 4 je Kategorie, und jedes hat Angebote", () => {
    const priced = parts.filter((part) => !unpriced.has(part.slug));
    expect(priced).toHaveLength(32);
    for (const category of CATEGORIES.filter((category) => !OPTIONAL_CATEGORIES.has(category))) {
      expect(priced.filter((part) => part.category === category)).toHaveLength(4);
    }
    for (const part of priced) expect([part.slug, hasOffer(part.slug)]).toEqual([part.slug, true]);
  });

  it("führt die übrigen Teile ohne erfundene Angebote", () => {
    expect(parts.map((part) => part.slug)).toEqual(expect.arrayContaining([...unpriced]));
    for (const slug of unpriced) expect([slug, hasOffer(slug)]).toEqual([slug, false]);
  });

  it("übernimmt Preis, Versand, Lieferbarkeit und Händler", () => {
    expect(offerOf("amd-ryzen-7-9800x3d-galaxus")).toMatchObject({ priceRappen: 39_500, availability: "in_stock" });
    expect(offerOf("amd-ryzen-5-9600x-brack")?.availability).toBe("unavailable");
    expect(offerOf("asus-tuf-gaming-b850-plus-wifi-galaxus")?.availability).toBe("orderable");
    expect(offerOf("arctic-freezer-36-interdiscount")).toMatchObject({ shippingRappen: 795, totalRappen: 2_690 });
    expect(offerOf("arctic-freezer-36-mediamarkt")?.shippingRappen).toBeNull();
    expect(offerOf("intel-core-ultra-7-265k-galaxus")?.seller).toBe("orderflow.ch");
    expect(offerOf("amd-ryzen-7-9800x3d-mediamarkt")?.seller).toBeNull();
    // «unbekannt» und «nicht gelistet» ergeben kein Angebot.
    expect(offerOf("asus-dual-geforce-rtx-5070-12gb-oc-interdiscount")).toBeUndefined();
  });

  it("belegt geprüfte Angaben mit Adresse und Datum und markiert nur gezeigte Werte als offen", () => {
    for (const part of parts) {
      if (part.specsSource === null) {
        expect([part.slug, part.specsCheckedOn, part.specsUnverified]).toEqual([part.slug, null, []]);
        continue;
      }
      expect(part.specsSource).toMatch(/^https:\/\//);
      expect(part.specsCheckedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      const shown = specRows(part)
        .filter((row) => row.value !== "unbekannt")
        .map((row) => row.key);
      expect([part.slug, part.specsUnverified.filter((field) => !shown.includes(field))]).toEqual([part.slug, []]);
    }
  });

  it("nennt Bedingungen des Gehäuses beim Mass und warnt entsprechend", () => {
    const [north] = build(["fractal-design-north-charcoal-black"]);
    const rows = specRows(north!.part);
    expect(rows.find((row) => row.key === "maxCoolerHeightMm")?.value).toBe(
      "170 mm (145 mm mit seitlicher Lüfterhalterung)",
    );
    expect(rows.map((row) => row.key)).not.toContain("coolerHeightWithSideBracketMm");

    const tight = checkCompatibility(
      build(["fractal-design-north-charcoal-black", "be-quiet-dark-rock-pro-6", "be-quiet-pure-power-13-m-850w"]),
    ).filter((check) => check.status === "warning");
    expect(tight.map((check) => check.id)).toEqual(["cooler-height", "psu-length"]);
  });

  it("zeigt alle Ampelfarben", () => {
    expect(offerOf("amd-ryzen-7-9800x3d-interdiscount")?.rating.color).toBe("green");
    expect(offerOf("amd-ryzen-5-9600x-galaxus")?.rating.color).toBe("green");
    expect(offerOf("amd-ryzen-7-9800x3d-galaxus")?.rating.color).toBe("red");
    expect(offerOf("amd-ryzen-7-7800x3d-galaxus")?.rating.color).toBe("yellow");
    expect(offerOf("amd-ryzen-5-9600x-brack")?.rating.color).toBe("gray");
    expect(offerOf("be-quiet-pure-power-13-m-850w-brack")?.rating.color).toBe("gray");
    expect(offerOf("be-quiet-dark-rock-pro-6-galaxus")?.rating.provisional).toBe(true);
  });

  it("zeigt den auffälligen Rabatt nur beim erfundenen Shop", () => {
    expect(offerOf(`corsair-rm850x-850w-${DEMO_SHOP}`)?.rating.color).toBe("red");
    expect(offers.filter((entry) => entry.offer.saleStartsOn).map((entry) => entry.offer.shopId)).toEqual([DEMO_SHOP]);
  });

  const totals = new Map(
    starterBuilds.map(({ id, items }) => {
      const lines = items.map(({ slug, quantity }) => ({
        slug,
        quantity,
        offers: rated.filter((offer) => offer.partSlug === slug),
      }));
      return [id, calculateBuild(lines, shops, null).cheapestMix] as const;
    }),
  );

  it.each(starterBuilds)("Start-Build $id ist vollständig, kaufbar und kompatibel", ({ id, items }) => {
    const chosen = build(items.map((item) => item.slug));
    const needed = CATEGORIES.filter((category) => !OPTIONAL_CATEGORIES.has(category));
    expect(chosen.map(({ part }) => part.category).sort()).toEqual([...needed].sort());
    // Offen bleibt nur der Hinweis, dass bei der Wasserkühlung die RAM-Höhe nicht geprüft ist.
    const notes = checkCompatibility(chosen).filter((check) => check.status !== "compatible");
    expect(notes.map((check) => [check.id, check.status])).toEqual([["ram-clearance", "info"]]);
    expect(overallStatus(checkCompatibility(chosen))).toBe("info");
    expect(totals.get(id)).toMatchObject({ missingSlugs: [] });
    expect(totals.get(id)?.totalRappen).not.toBeNull();
    for (const { part } of chosen) {
      expect([part.slug, part.color]).not.toContain("white");
      // Nur die Wasserkühlung darf leuchten.
      if (part.category !== "cooler") expect([part.slug, part.lighting]).not.toContain(true);
    }
  });

  it("staffelt die Start-Builds nach Budget", () => {
    const total = (id: string) => totals.get(id)!.totalRappen!;
    expect(new Set(starterBuilds.map((entry) => entry.id)).size).toBe(starterBuilds.length);
    expect(total("spiele-sparsam")).toBeLessThan(total("spiele-1440p"));
    expect(total("spiele-1440p")).toBeLessThan(total("spiele-und-schnitt"));
  });

  it("erlaubt bewusst inkompatible Kombinationen", () => {
    const checks = checkCompatibility(build(["intel-core-ultra-7-265k", "gigabyte-b650-eagle-ax"]));
    expect(overallStatus(checks)).toBe("incompatible");
  });
});
