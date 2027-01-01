import { describe, expect, it, vi } from "vitest";
import { specSchemas } from "@/domain/specs";
import { CATEGORIES } from "@/domain/types";
import { importedParts } from "./opendb";
import { parts } from "./seed/parts";

vi.mock("server-only", () => ({}));

const imported = importedParts();

describe("Übernommene Teile", () => {
  it.each(CATEGORIES)("%s passt zum Schema und ist brauchbar viel", (category) => {
    const own = imported.filter((part) => part.category === category);
    expect(own.length).toBeGreaterThan(200);
    for (const part of own) specSchemas[category].parse(part.specs);
  });

  it("hat eindeutige Slugs, auch gegenüber den eigenen Teilen", () => {
    const slugs = [...imported, ...parts].map((part) => part.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(slugs.filter((slug) => !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 80)).toEqual([]);
  });

  it("nennt je Teil seinen Eintrag im festgehaltenen Stand und die Lizenz", () => {
    for (const part of imported) {
      expect(part.source).toContain("/blob/ef7e601b78875a931a4ad9fa1ccce7000f3e5ecf/open-db/");
      expect(part.license).toBe("ODC-By 1.0");
    }
  });
});
