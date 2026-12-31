import { describe, expect, it } from "vitest";
import type { Part } from "@/domain/types";
import { MAX_QUANTITY, normalizeBuild, putPart, sameBuild, setQuantity } from "./items";

const part = (slug: string, category: Part["category"]) => ({ slug, category }) as Part;
const parts = new Map(
  [part("cpu-a", "cpu"), part("cpu-b", "cpu"), part("ssd-a", "ssd"), part("ssd-b", "ssd")].map((p) => [p.slug, p]),
);
const get = (slug: string) => parts.get(slug)!;

describe("putPart", () => {
  it("ersetzt in Kategorien mit nur einem Teil", () => {
    expect(putPart([{ slug: "cpu-a", quantity: 1 }], parts, get("cpu-b"))).toEqual([{ slug: "cpu-b", quantity: 1 }]);
  });

  it("ergänzt bei SSDs und behält beim Ersetzen die Menge", () => {
    const two = putPart([{ slug: "ssd-a", quantity: 2 }], parts, get("ssd-b"));
    expect(two).toHaveLength(2);
    expect(putPart([{ slug: "ssd-a", quantity: 2 }], parts, get("ssd-b"), "ssd-a")).toEqual([
      { slug: "ssd-b", quantity: 2 }
    ]);
  });

  it("führt kein Teil doppelt", () => {
    const items = [
      { slug: "ssd-a", quantity: 1 },
      { slug: "ssd-b", quantity: 1 },
    ];
    expect(putPart(items, parts, get("ssd-b"), "ssd-a")).toEqual([{ slug: "ssd-b", quantity: 1 }]);
  });
});

describe("normalizeBuild", () => {
  it("behält bekannte Teile, je Einzel-Kategorie eines, und begrenzt die Mengen", () => {
    const items = [
      { slug: "cpu-a", quantity: 3 },
      { slug: "weg", quantity: 1 },
      { slug: "cpu-b", quantity: 1 },
      { slug: "ssd-a", quantity: 16 },
      { slug: "ssd-b", quantity: 2 },
    ];
    expect(normalizeBuild(items, parts)).toEqual([
      { slug: "cpu-a", quantity: 1 },
      { slug: "ssd-a", quantity: MAX_QUANTITY },
      { slug: "ssd-b", quantity: 2 },
    ]);
  });
});

describe("Mengen und Vergleich", () => {
  it("begrenzt die Menge", () => {
    const items = [{ slug: "ssd-a", quantity: 1 }];
    expect(setQuantity(items, "ssd-a", 99)[0]?.quantity).toBe(MAX_QUANTITY);
    expect(setQuantity(items, "ssd-a", 0)[0]?.quantity).toBe(1);
  });

  it("vergleicht ohne Rücksicht auf die Reihenfolge", () => {
    const a = { slug: "cpu-a", quantity: 1 };
    const b = { slug: "ssd-a", quantity: 2 };
    expect(sameBuild([a, b], [b, a])).toBe(true);
    expect(sameBuild([a], [{ ...a, quantity: 2 }])).toBe(false);
  });
});
