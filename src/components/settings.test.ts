import { describe, expect, it } from "vitest";
import { addSavedBuild, MAX_SAVED_BUILDS, parseSettings, restoreSavedBuild, type SavedBuild } from "./settings";

const item = { slug: "amd-ryzen-7-7800x3d", quantity: 1 };
const build = (id: string, name = id): SavedBuild => ({ id, name, items: [item], savedAt: "2026-12-31T10:00:00Z" });

describe("gespeicherte Builds", () => {
  it("legt neue zuoberst ab und ersetzt gleichnamige", () => {
    const saved = addSavedBuild([build("1", "A"), build("2", "B")], build("3", "B"));
    expect(saved?.map((entry) => entry.id)).toEqual(["3", "1"]);
  });

  it("nimmt bei voller Liste nur noch gleichnamige an", () => {
    const full = Array.from({ length: MAX_SAVED_BUILDS }, (_, i) => build(String(i)));
    expect(addSavedBuild(full, build("neu"))).toBeNull();
    expect(addSavedBuild(full, build("neu", "0"))).toHaveLength(MAX_SAVED_BUILDS);
  });

  it("stellt einen gelöschten an seiner Stelle wieder her", () => {
    const restored = restoreSavedBuild([build("1"), build("3")], build("2"), 1);
    expect(restored.map((entry) => entry.id)).toEqual(["1", "2", "3"]);
    expect(restoreSavedBuild(restored, build("2"), 1)).toHaveLength(3);
  });
});

describe("gespeicherte Einstellungen", () => {
  it("übernimmt das bisherige Format und lässt Entferntes weg", () => {
    const old = { items: [item], favorite: null };
    // Standort und Filter gab es früher, sie stehen noch in alten Einträgen.
    const settings = parseSettings(JSON.stringify({ ...old, location: { zip: "8001" }, filters: { deliveryOnly: true } }));
    expect(settings).toMatchObject(old);
    expect(Object.keys(settings)).not.toContain("location");
    expect(Object.keys(settings)).not.toContain("filters");
    expect(settings.saved).toEqual([]);
    expect(settings.compare).toEqual([]);
    expect(settings.budgetRappen).toBeNull();
    expect(settings.gpuVertical).toBe(false);
  });

  it("verwirft nur ungültige Werte", () => {
    const settings = parseSettings(
      JSON.stringify({
        items: [item, { slug: "../x", quantity: 1 }, { slug: "ok", quantity: 0 }, item],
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
    expect(settings.budgetRappen).toBeNull();
    expect(settings.compare).toEqual(["a", "b", "c"]);
    expect(settings.saved.map((build) => build.id)).toEqual(["1"]);
  });

  it("prüft Budget, Lieblingsshop und gespeicherte Builds im Einzelnen", () => {
    const settings = parseSettings(
      // 1e999 liest JSON als Infinity.
      '{"budgetRappen":1e999,' +
        '"favorite":{"shopId":"galaxus","thresholdRappen":12.5},' +
        '"items":[["a"],{"slug":"a","quantity":17}],"compare":[1,"ok"],' +
        '"saved":[{"id":"1","name":"Ohne Teile","savedAt":"2026-12-31T10:00:00Z"}]}',
    );
    expect(settings).toMatchObject({ budgetRappen: null, items: [], compare: ["ok"], saved: [] });
    expect(settings.favorite).toEqual({ shopId: "galaxus", thresholdRappen: 500 });
  });

  it("fällt bei beschädigtem Inhalt auf die Standardwerte zurück", () => {
    for (const raw of [null, "{", "42", "null"]) {
      expect(parseSettings(raw)).toMatchObject({ items: [], favorite: { shopId: "galaxus" } });
    }
  });
});
