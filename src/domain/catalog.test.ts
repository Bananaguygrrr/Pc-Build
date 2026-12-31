import { describe, expect, it } from "vitest";
import { parts } from "@/data/seed/parts";
import {
  capacityLabel,
  catalogQuery,
  compareHref,
  facetsOf,
  filterListings,
  NO_FILTERS,
  parseCompare,
  parsePrice,
  readCatalogState,
  sortListings,
  toggleCompare,
  type Listing,
  type PartFilters,
} from "./catalog";
import { part } from "./compatibility/fixtures";
import type { Part, RatedOffer, RatingColor } from "./types";

const offer = (totalRappen: number | null, color: RatingColor = "yellow") =>
  ({ totalRappen, rating: { color } }) as RatedOffer;

function listing(value: Part, totalRappen: number | null = 10_000, color?: RatingColor): Listing {
  return { part: value, offer: totalRappen === null ? null : offer(totalRappen, color) };
}

const cpu: Part = {
  ...part("cpu", { socket: "AM5" }),
  slug: "cpu",
  manufacturer: "AMD",
  name: "Ryzen 7 9800X3D",
  mpn: "100-100001084WOF",
  gtin: "730143315289",
  color: null,
  lighting: false,
};
const board: Part = {
  ...part("motherboard", { socket: "AM5", chipset: "B850" }),
  slug: "board",
  manufacturer: "Gigabyte",
  name: "B850 Eagle WiFi",
  color: "black",
  lighting: null,
};
const ram: Part = {
  ...part("ram", { capacityGb: 32, speedMts: 6000 }),
  slug: "ram",
  manufacturer: "Kingston",
  name: "FURY Beast DDR5-6000, 2 × 16 GB",
  color: "black",
  lighting: false,
};
const gpu: Part = {
  ...part("gpu", { chip: "GeForce RTX 5070 Ti", vramGb: 16 }),
  slug: "gpu",
  manufacturer: "MSI",
  name: "GeForce RTX 5070 Ti Ventus 3X OC 16 GB",
  color: "white",
  lighting: true,
};
const ssd: Part = {
  ...part("ssd", { capacityGb: 2000 }),
  slug: "ssd",
  manufacturer: "Samsung",
  name: "990 PRO 2 TB",
  color: null,
  lighting: false,
};
const psu: Part = {
  ...part("psu", { wattage: 850 }),
  slug: "psu",
  manufacturer: "Corsair",
  name: "RM850x",
};
const cooler: Part = {
  ...part("cooler", { kind: "aio", radiatorMm: 360, sockets: ["AM5", "LGA1851"] }),
  slug: "cooler",
  manufacturer: "Arctic",
  name: "Liquid Freezer III",
};
const pcCase: Part = { ...part("case"), slug: "case", manufacturer: "be quiet!", name: "Pure Base 501" };

const all = [cpu, board, ram, gpu, ssd, psu, cooler, pcCase].map((value) => listing(value));

const search = (query: string) => filterListings(all, query, NO_FILTERS).map(({ part }) => part.slug);
const filtered = (filters: Partial<PartFilters>, list = all) =>
  filterListings(list, "", { ...NO_FILTERS, ...filters }).map(({ part }) => part.slug);

describe("Suche", () => {
  it("findet über Name, Hersteller und Kategorie, unabhängig von Gross- und Kleinschreibung", () => {
    expect(search("ryzen")).toEqual(["cpu"]);
    expect(search("KINGSTON fury")).toEqual(["ram"]);
    expect(search("grafikkarte")).toEqual(["gpu"]);
    expect(search("be quiet")).toEqual(["case"]);
  });

  it("verlangt alle Wörter, in beliebiger Reihenfolge", () => {
    expect(search("9800x3d amd")).toEqual(["cpu"]);
    expect(search("amd kingston")).toEqual([]);
  });

  it("ignoriert Umlaute, auch ausgeschrieben", () => {
    for (const query of ["gehäuse", "gehause", "gehaeuse", "GEHÄUSE"]) expect(search(query)).toEqual(["case"]);
    expect(search("wasserkuehlung")).toEqual(["cooler"]);
  });

  it("versteht Werte mit Einheit, mit oder ohne Leerzeichen", () => {
    expect(search("32 GB")).toEqual(["ram"]);
    expect(search("32gb")).toEqual(["ram"]);
    expect(search("2 TB")).toEqual(["ssd"]);
    expect(search("2000gb")).toEqual(["ssd"]);
    expect(search("850 Watt")).toEqual(["psu"]);
    expect(search("2x16 6000 MHz")).toEqual(["ram"]);
    // «16 GB» ist die Gesamtkapazität, nicht ein Modul aus «2 × 16 GB».
    expect(search("16 GB")).toEqual(["gpu"]);
  });

  it("findet Sockel, Chipsatz und Grafikchip, auch zusammengeschrieben", () => {
    expect(search("am5")).toEqual(["cpu", "board", "cooler"]);
    expect(search("b850")).toEqual(["board"]);
    expect(search("rtx5070")).toEqual(["gpu"]);
    expect(search("gigabyte b850")).toEqual(["board"]);
  });

  it("findet Herstellernummer und EAN, auch mit führender Null oder ohne Bindestrich", () => {
    expect(search("100-100001084WOF")).toEqual(["cpu"]);
    expect(search("100100001084wof")).toEqual(["cpu"]);
    expect(search("0730143315289")).toEqual(["cpu"]);
  });

  it("zählt Zahlen nur ab ihrem Anfang", () => {
    const big = { ...ssd, slug: "big", name: "Archiv 16 TB", specs: { ...ssd.specs, capacityGb: 16_000 } } as Part;
    expect(filterListings([listing(big)], "6 tb", NO_FILTERS)).toEqual([]);
    expect(filterListings([listing(big)], "16 tb", NO_FILTERS)).toHaveLength(1);
    // Ziffern aus «DDR5-6000» dürfen nicht zu «5600» zusammenwachsen.
    expect(search("5600")).toEqual([]);
    expect(search("9800x3d 3d")).toEqual(["cpu"]);
  });

  it("findet Farbe und Beleuchtung", () => {
    expect(search("weiss")).toEqual(["gpu"]);
    expect(search("weiß")).toEqual(["gpu"]);
    expect(search("beleuchtet")).toEqual(["gpu"]);
  });
});

describe("Filter", () => {
  it("lässt bei aktivem Filter unbekannte Werte weg", () => {
    expect(filtered({ color: "black" })).toEqual(["board", "ram", "psu", "cooler", "case"]);
    expect(filtered({ lighting: false })).not.toContain("board");
    expect(filtered({ lighting: true })).toEqual(["gpu"]);
    const unpriced = [listing(cpu, null), listing(ram, 5_000)];
    expect(filtered({ maxRappen: 20_000 }, unpriced)).toEqual(["ram"]);
  });

  it("filtert nach Preis inklusive Versand, Hersteller, Sockel, Kapazität und Leistung", () => {
    expect(filtered({ maxRappen: 10_000 })).toHaveLength(all.length);
    expect(filtered({ maxRappen: 9_999 })).toEqual([]);
    expect(filtered({ manufacturer: "MSI" })).toEqual(["gpu"]);
    expect(filtered({ socket: "LGA1851" })).toEqual(["cooler"]);
    expect(filtered({ capacityGb: 16 })).toEqual(["gpu"]);
    expect(filtered({ capacityGb: 2000 })).toEqual(["ssd"]);
    expect(filtered({ minWattage: 750 })).toEqual(["psu"]);
    expect(filtered({ minWattage: 1000 })).toEqual([]);
  });

  it("bietet Werte der Kategorie an, Sockel und Kapazität nur innerhalb einer Kategorie", () => {
    const facets = facetsOf("ram", [ram, { ...ram, specs: { ...ram.specs, capacityGb: 64 } } as Part]);
    expect(facets.capacities).toEqual([32, 64]);
    expect(facets.colors).toEqual(["black"]);
    expect(facetsOf(null, [cpu, ram]).capacities).toEqual([]);
    expect(facetsOf("motherboard", [board]).lighting).toBe(false);
    expect(facetsOf("cooler", [cooler]).sockets).toEqual(["AM5", "LGA1851"]);
  });
});

describe("Sortierung", () => {
  const list = [listing(psu, null), listing(cpu, 30_000, "red"), listing(ram, 10_000, "green"), listing(gpu, 20_000)];
  const sorted = (sort: Parameters<typeof sortListings>[1]) => sortListings(list, sort).map(({ part }) => part.slug);

  it("sortiert nach Preis, Teile ohne Preis immer zuletzt", () => {
    expect(sorted("price")).toEqual(["ram", "gpu", "cpu", "psu"]);
    expect(sorted("price-desc")).toEqual(["cpu", "gpu", "ram", "psu"]);
  });

  it("sortiert nach Preisampel und Name", () => {
    expect(sorted("rating")).toEqual(["ram", "gpu", "cpu", "psu"]);
    expect(sorted("name")).toEqual(["cpu", "psu", "ram", "gpu"]);
  });

  it("ordnet Namen und Hersteller wie Intl für Deutsch in der Schweiz", () => {
    const collator = new Intl.Collator("de-CH", { numeric: true });
    const label = (value: Part) => `${value.manufacturer} ${value.name}`;
    const made = ["Ärger 10", "Arger 9", "Özel", "Ozean", "zeta", "Alpha 2", "Alpha 10", "X-1", "X1", "X 1", "B650M", "B650 Plus"];
    const samples = [...parts, ...made.map((name) => ({ ...cpu, slug: name, manufacturer: "Muster", name }))];
    const expected = samples.toSorted((a, b) => collator.compare(label(a), label(b)));
    const byName = sortListings(samples.map((value) => listing(value, null)), "name");
    expect(byName.map(({ part }) => part.slug)).toEqual(expected.map((value) => value.slug));

    const manufacturers = [...new Set(parts.map((value) => value.manufacturer))];
    expect(facetsOf(null, parts).manufacturers).toEqual(manufacturers.toSorted(collator.compare));
  });
});

describe("Höchstpreis", () => {
  it("liest Beträge mit Tausenderzeichen und Rappen", () => {
    expect(parsePrice("1’000")).toBe(100_000);
    expect(parsePrice("99.90")).toBe(9_990);
    expect(parsePrice("99,9")).toBe(9_990);
    expect(parsePrice(" ")).toBeNull();
    expect(parsePrice("-5")).toBeUndefined();
    expect(parsePrice("12a")).toBeUndefined();
  });
});

describe("Adresse des Katalogs", () => {
  it("schreibt und liest denselben Zustand", () => {
    const state = {
      query: "ddr5 32 GB",
      category: "ram" as const,
      filters: { ...NO_FILTERS, maxRappen: 19_990, manufacturer: "Kingston", capacityGb: 32, color: "black" as const, lighting: false },
      sort: "price-desc" as const,
    };
    expect(readCatalogState(new URLSearchParams(catalogQuery(state)))).toEqual(state);
    expect(catalogQuery({ query: "", category: null, filters: NO_FILTERS, sort: "price" })).toBe("");
  });

  it("ignoriert Ungültiges und Filter anderer Kategorien", () => {
    const state = readCatalogState(
      new URLSearchParams("kategorie=toaster&preis=-5&farbe=pink&licht=vielleicht&sort=zufall&gb=32"),
    );
    expect(state).toEqual({ query: "", category: null, filters: NO_FILTERS, sort: "price" });
    expect(readCatalogState(new URLSearchParams("kategorie=cpu&gb=32&watt=800&sockel=AM5")).filters).toEqual({
      ...NO_FILTERS,
      socket: "AM5",
    });
  });
});

describe("Vergleich", () => {
  const sameCategory = (slug: string) => slug.startsWith("cpu");

  it("liest die Teile aus der Adresse ohne Doppelte und höchstens drei", () => {
    expect(parseCompare("cpu-1,cpu-2,cpu-1", 3)).toEqual({ slugs: ["cpu-1", "cpu-2"], broken: false, tooMany: false });
    expect(parseCompare("a,b,c,d", 3)).toEqual({ slugs: ["a", "b", "c"], broken: false, tooMany: true });
    expect(parseCompare("A B,<x>", 3)).toEqual({ slugs: [], broken: true, tooMany: false });
    expect(parseCompare("", 3)).toEqual({ slugs: [], broken: false, tooMany: false });
    expect(compareHref(["a", "b"])).toBe("/vergleich?teile=a,b");
    expect(compareHref([])).toBe("/vergleich");
  });

  it("nimmt höchstens drei Teile derselben Kategorie", () => {
    expect(toggleCompare([], "cpu-1", sameCategory, 3)).toEqual({ compare: ["cpu-1"], change: "added" });
    expect(toggleCompare(["cpu-1"], "cpu-1", sameCategory, 3)).toEqual({ compare: [], change: "removed" });
    expect(toggleCompare(["cpu-1", "cpu-2", "cpu-3"], "cpu-4", sameCategory, 3).change).toBe("full");
    expect(toggleCompare(["gpu-1"], "cpu-1", sameCategory, 3)).toEqual({ compare: ["cpu-1"], change: "restarted" });
  });

  it("schreibt grosse Kapazitäten in TB", () => {
    expect(capacityLabel(2000)).toBe("2 TB");
    expect(capacityLabel(64)).toBe("64 GB");
  });
});
