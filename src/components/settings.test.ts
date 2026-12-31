import { describe, expect, it } from "vitest";
import { parseSettings } from "./settings";

const item = { slug: "amd-ryzen-7-7800x3d", quantity: 1 };

describe("gespeicherte Einstellungen", () => {
  it("übernimmt das bisherige Format", () => {
    const old = {
      items: [item],
      location: { zip: "8001", city: "Zürich", lat: 47.37, lon: 8.54 },
      filters: { pickupWithinKm: 10, deliveryOnly: false, domesticOnly: false },
      favorite: null,
    };
    const settings = parseSettings(JSON.stringify(old));
    expect(settings).toMatchObject(old);
    expect(settings.saved).toEqual([]);
    expect(settings.compare).toEqual([]);
    expect(settings.budgetRappen).toBeNull();
  });

  it("verwirft nur ungültige Werte", () => {
    const settings = parseSettings(
      JSON.stringify({
        items: [item, { slug: "../x", quantity: 1 }, { slug: "ok", quantity: 0 }, item],
        location: { zip: "80", city: 1 },
        budgetRappen: -1,
        compare: ["a", "b", "c", "d"],
        saved: [
          { id: "1", name: "Mein PC", items: [item], savedAt: "2026-12-31T10:00:00Z" },
          { id: "2", name: "", items: [item], savedAt: "2026-12-31T10:00:00Z" },
          { id: "3", name: "Leer", items: [], savedAt: "2026-12-31T10:00:00Z" },
        ],
      }),
    );
    expect(settings.items).toEqual([item]);
    expect(settings.location).toBeNull();
    expect(settings.budgetRappen).toBeNull();
    expect(settings.compare).toEqual(["a", "b", "c"]);
    expect(settings.saved.map((build) => build.id)).toEqual(["1"]);
  });

  it("fällt bei beschädigtem Inhalt auf die Standardwerte zurück", () => {
    for (const raw of [null, "{", "42", "null"]) {
      expect(parseSettings(raw)).toMatchObject({ items: [], favorite: { shopId: "galaxus" } });
    }
  });
});
