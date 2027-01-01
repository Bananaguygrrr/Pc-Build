import { describe, expect, it, vi } from "vitest";
import { NO_FILTERS } from "@/domain/catalog";
import { searchParts, type Search } from "./queries";

vi.mock("server-only", () => ({}));

const search = (change: Partial<Search> = {}) =>
  searchParts({ category: null, query: "", filters: NO_FILTERS, sort: "price", offset: 0, limit: 40, ...change });

describe("Suche über alle Teile", () => {
  it("liefert seitenweise, Teile mit Preis zuerst", () => {
    const first = search({ category: "gpu" });
    const second = search({ category: "gpu", offset: 40 });
    expect(first.total).toBeGreaterThan(2000);
    expect(first.entries).toHaveLength(40);
    expect(first.entries[0]!.offers.length).toBeGreaterThan(0);
    expect(new Set([...first.entries, ...second.entries].map(({ part }) => part.slug)).size).toBe(80);
  });

  it("findet übernommene Teile über den Namen ohne Leerzeichen", () => {
    const found = search({ category: "gpu", query: "rtx5070ti" });
    expect(found.total).toBeGreaterThan(20);
    for (const { part } of found.entries) expect(part.name.replace(/\s/g, "").toLowerCase()).toContain("5070ti");
  });

  it("nimmt kurze Zusätze wie «ti» als ganzes Wort, nicht als Teil von «Edition»", () => {
    for (const { part } of search({ category: "gpu", query: "5070 ti", limit: 400 }).entries) {
      expect(part.category === "gpu" && part.specs.chip).toContain("5070 Ti");
    }
  });

  it("stellt Teile, die nicht zum Build passen, hinten an oder lässt sie weg", () => {
    const fit = { items: [{ slug: "gigabyte-b850-aorus-elite-wifi7", quantity: 1 }], only: false };
    const all = search({ category: "cpu", fit });
    const fitting = search({ category: "cpu", fit: { ...fit, only: true } });
    expect(all.total).toBe(search({ category: "cpu" }).total);
    expect(fitting.total).toBeLessThan(all.total);
    for (const { part } of fitting.entries) expect(part.category === "cpu" && part.specs.socket).toBe("AM5");
  });

  it("merkt sich, was passt, je Build", () => {
    const sockets = (board: string) => {
      const fit = { items: [{ slug: board, quantity: 1 }], only: true };
      return new Set(search({ category: "cpu", fit }).entries.map(({ part }) => part.category === "cpu" && part.specs.socket));
    };
    expect(sockets("gigabyte-b850-aorus-elite-wifi7")).toEqual(new Set(["AM5"]));
    const intel = "asrock-z890-lightning-wifi-ddr5-atx";
    expect(sockets(intel)).toEqual(new Set(["LGA1851"]));
    expect(sockets("gigabyte-b850-aorus-elite-wifi7")).toEqual(new Set(["AM5"]));
  });
});
