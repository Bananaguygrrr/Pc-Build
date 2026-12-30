import { describe, expect, it } from "vitest";
import { DEMO_NOW } from "@/config/pricing";
import { exampleBuild } from "@/data/example-build";
import { rateEntry } from "@/domain/pricing";
import { CATEGORIES } from "@/domain/types";
import { seed } from "./index";

const rated = seed.parts.flatMap((part) =>
  rateEntry(
    seed.offers.filter((entry) => entry.offer.partSlug === part.slug),
    DEMO_NOW,
  ).offers,
);

function ratingOf(id: string) {
  return rated.find((offer) => offer.id === id)?.rating;
}

describe("Beispieldaten", () => {
  it("haben eindeutige Schlüssel und gültige Bezüge", () => {
    const slugs = seed.parts.map((part) => part.slug);
    const shopIds = seed.shops.map((shop) => shop.id);
    const offerIds = seed.offers.map((entry) => entry.offer.id);

    expect(new Set(slugs).size).toBe(slugs.length);
    expect(new Set(offerIds).size).toBe(offerIds.length);
    for (const { offer } of seed.offers) {
      expect(slugs).toContain(offer.partSlug);
      expect(shopIds).toContain(offer.shopId);
    }
    for (const branch of seed.branches) expect(shopIds).toContain(branch.shopId);
  });

  it("enthalten je Kategorie mindestens drei Teile", () => {
    for (const category of CATEGORIES) {
      expect(seed.parts.filter((part) => part.category === category).length).toBeGreaterThanOrEqual(3);
    }
  });

  it("liefern 90 Tage Verlauf bis zum Vortag des Demo-Datums", () => {
    for (const { history } of seed.offers) {
      expect(history).toHaveLength(90);
      expect(history[0]?.day).toBe("2026-10-01");
      expect(history.at(-1)?.day).toBe("2026-12-29");
    }
  });

  it("bilden mit dem Beispiel-Build jede Kategorie genau einmal ab", () => {
    const categories = exampleBuild.map((item) => seed.parts.find((part) => part.slug === item.slug)?.category);
    expect(categories.sort()).toEqual([...CATEGORIES].sort());
  });

  it("zeigen die vorgesehenen Ampelfarben", () => {
    expect(ratingOf("amd-ryzen-5-7600-galaxus")?.color).toBe("green");
    expect(ratingOf("amd-ryzen-7-9800x3d-digitec")?.color).toBe("green");
    expect(ratingOf("samsung-990-pro-1tb-brack")?.color).toBe("green");
    expect(ratingOf("amd-ryzen-5-7600-digitec")?.color).toBe("yellow");
    expect(ratingOf("msi-mag-b650-tomahawk-wifi-mediamarkt")?.color).toBe("red");
    expect(ratingOf("msi-rtx-4070-super-ventus-2x-pixelgipfel")?.color).toBe("red");
    expect(ratingOf("asus-tuf-rtx-5080-oc-digitec")?.color).toBe("gray");
    expect(ratingOf("nzxt-h5-flow-brack")?.color).toBe("gray");
    expect(ratingOf("kingston-fury-beast-ddr5-5600-16gb-galaxus")?.color).toBe("gray");
    expect(ratingOf("arctic-liquid-freezer-iii-240-galaxus")?.provisional).toBe(true);
  });

  it("enthalten Fake-Rabatte, die rot bewertet werden", () => {
    for (const id of ["corsair-vengeance-ddr5-6000-32gb-mediamarkt", "sapphire-pulse-rx-7800-xt-brack"]) {
      expect(ratingOf(id)).toMatchObject({ color: "red" });
    }
  });
});
