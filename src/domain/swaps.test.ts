import { describe, expect, it } from "vitest";
import { part } from "./compatibility/fixtures";
import { checkCompatibility } from "./compatibility";
import { cheaperSwaps, fixSwaps } from "./swaps";
import type { CatalogEntry, Part, RatedOffer, Shop } from "./types";

const shop: Shop = {
  id: "a",
  name: "Shop A",
  country: "CH",
  deliversTo: ["CH"],
  website: "https://example.com",
  shippingRappen: 0,
  freeShippingFromRappen: null,
  dataSource: "test",
};

function offer(slug: string, priceRappen: number, extra: Partial<RatedOffer> = {}): RatedOffer {
  const shippingRappen = extra.shippingRappen === undefined ? 0 : extra.shippingRappen;
  return {
    id: `${slug}-a`,
    partSlug: slug,
    shopId: "a",
    currency: "CHF",
    priceRappen,
    shippingRappen,
    availability: "in_stock",
    deliveryNote: null,
    seller: null,
    strikePriceRappen: null,
    saleStartsOn: null,
    url: "https://example.com",
    affiliate: false,
    source: "test",
    observedAt: "2026-12-30T06:00:00Z",
    totalRappen: shippingRappen === null ? null : priceRappen + shippingRappen,
    rating: { color: "yellow", provisional: false, reason: "", asOf: "2026-12-30T06:00:00Z", reference: null },
    buyable: true,
    ...extra,
  };
}

/** Teil mit eigenem Namen und einem Angebot. */
function item<P extends Part>(slug: string, base: P, price: number, extra: Partial<RatedOffer> = {}): CatalogEntry {
  return { part: { ...base, slug, name: slug }, offers: [offer(slug, price, extra)], cheapestOfferId: `${slug}-a` };
}

const cpu = item("cpu", part("cpu"), 30_000);
const board = item("board", part("motherboard", { biosConfirmedCpus: ["cpu"] }), 20_000);
const ram = item("ram", part("ram"), 40_000);
const ssd = item("ssd", part("ssd"), 20_000);
const gpu = item("gpu", part("gpu"), 90_000);
const psu = item("psu", part("psu"), 12_000);
const pcCase = item("case", part("case"), 12_000);
const cooler = item("cooler", part("cooler"), 8_000);
const base = [cpu, board, ram, ssd, gpu, psu, pcCase, cooler];
const build = (entries: CatalogEntry[] = base) => entries.map(({ part }) => ({ slug: part.slug, quantity: 1 }));
const cheaper = (current: CatalogEntry[], candidates: CatalogEntry[]) =>
  cheaperSwaps(build(current), [...current, ...candidates], [shop]);

const boardCandidate = (price: number, specs: Parameters<typeof part<"motherboard">>[1] = {}) =>
  item("board-2", part("motherboard", { biosConfirmedCpus: ["cpu"], ...specs }), price);
const ramCandidate = (price: number, specs: Parameters<typeof part<"ram">>[1] = {}) =>
  item("ram-2", part("ram", specs), price);

describe("Günstiger", () => {
  it("findet gleichwertige Teile, nach Ersparnis sortiert", () => {
    expect(cheaper(base, [boardCandidate(19_000), ramCandidate(35_000)])).toEqual([
      { from: "ram", to: "ram-2", savingRappen: 5_000 },
      { from: "board", to: "board-2", savingRappen: 1_000 },
    ]);
  });

  it("schlägt nichts vor, was den Einbau hochkant verschlechtert", () => {
    // Liegend passt auch die dickere Karte, hochkant nur bis 3 Steckplätze.
    const narrow = item("case", part("case", { maxGpuSlots: 7, maxVerticalGpuSlots: 3 }), 12_000);
    const thick = item("gpu-2", part("gpu", { slots: 4 }), 80_000);
    const current = base.map((entry) => (entry.part.category === "case" ? narrow : entry));
    const swapped = (gpuVertical: boolean) =>
      cheaperSwaps(build(current), [...current, thick], [shop], null, null, { gpuVertical }).map(({ to }) => to);
    expect(swapped(false)).toEqual(["gpu-2"]);
    expect(swapped(true)).toEqual([]);
  });

  it("rechnet die Ersparnis für die gewählte Kaufvariante", () => {
    const other = { ...shop, id: "b", name: "Shop B" };
    const twoShops = (slug: string, atA: number, atB: number): CatalogEntry => ({
      ...item(slug, part("ram"), atA),
      offers: [offer(slug, atA), offer(slug, atB, { id: `${slug}-b`, shopId: "b" })],
    });
    const current = twoShops("ram-alt", 40_000, 39_600);
    const better = twoShops("ram-neu", 39_000, 35_000);
    const entries = [...base.filter((entry) => entry !== ram), current, better];
    const items = build([...base.filter((entry) => entry !== ram), current]);
    const rule = { shopId: "a", thresholdRappen: 500 };
    const saving = (variantId: string | null) =>
      cheaperSwaps(items, entries, [shop, other], rule, variantId).map((swap) => swap.savingRappen);

    // Vorzug: bisher bei a für 400.00, danach bei b für 350.00.
    expect(saving(null)).toEqual([5_000]);
    expect(saving("mix")).toEqual([4_600]);
    expect(saving("a")).toEqual([1_000]);
  });

  it("verlangt mindestens CHF 5", () => {
    expect(cheaper(base, [boardCandidate(19_501)])).toEqual([]);
    expect(cheaper(base, [boardCandidate(19_500)])).toHaveLength(1);
  });

  it("schlägt je Kategorie nur den besten Tausch vor", () => {
    const other = { ...boardCandidate(15_000), part: { ...boardCandidate(15_000).part, slug: "board-3" } };
    other.offers = [offer("board-3", 15_000)];
    expect(cheaper(base, [boardCandidate(19_000), other])).toEqual([
      { from: "board", to: "board-3", savingRappen: 5_000 },
    ]);
  });

  it("rechnet den Versand mit", () => {
    const shipped = item("board-2", part("motherboard", { biosConfirmedCpus: ["cpu"] }), 19_000, {
      shippingRappen: 900,
    });
    expect(cheaper(base, [shipped])).toEqual([]);
    const unknown = item("board-2", part("motherboard", { biosConfirmedCpus: ["cpu"] }), 10_000, {
      shippingRappen: null,
    });
    expect(cheaper(base, [unknown])).toEqual([]);
  });

  it("tauscht nie Prozessor, Gehäuse oder Kühler", () => {
    const others = [
      item("cpu-2", part("cpu"), 10_000),
      item("case-2", part("case"), 5_000),
      item("cooler-2", part("cooler"), 1_000),
    ];
    expect(cheaper(base, others)).toEqual([]);
  });

  it.each([
    ["weniger M.2-Plätze", boardCandidate(10_000, { m2Slots: [{ lengthsMm: [80], protocols: ["NVMe"] }] })],
    ["anderer Chipsatz", boardCandidate(10_000, { chipset: "A620" })],
    ["weniger SATA", boardCandidate(10_000, { sataPorts: 1 })],
    ["unbekannter Wert", boardCandidate(10_000, { maxRamGb: null })],
    ["langsamerer RAM", ramCandidate(10_000, { speedMts: 5600 })],
    ["höhere Latenz", ramCandidate(10_000, { casLatency: 36 })],
    ["höhere Module", ramCandidate(10_000, { heightMm: 39 })],
    ["weniger Kapazität", ramCandidate(10_000, { capacityGb: 16 })],
    ["anderer Grafikchip", item("gpu-2", part("gpu", { chip: "Anders" }), 50_000)],
    ["weniger Videospeicher", item("gpu-2", part("gpu", { vramGb: 8 }), 50_000)],
    ["kleinere SSD", item("ssd-2", part("ssd", { capacityGb: 500 }), 5_000)],
    ["anderes Protokoll", item("ssd-2", part("ssd", { protocol: "SATA" }), 5_000)],
    ["tiefere Effizienz", item("psu-2", part("psu", { efficiency: "80 Plus Bronze" }), 5_000)],
    ["weniger Stecker", item("psu-2", part("psu", { pcie12v2x6: 0 }), 5_000)],
    ["weniger Watt", item("psu-2", part("psu", { wattage: 700 }), 5_000)],
  ])("lehnt ab: %s", (_, candidate) => {
    expect(cheaper(base, [candidate])).toEqual([]);
  });

  it("nimmt eine höhere Effizienz an", () => {
    const platinum = item("psu-2", part("psu", { efficiency: "80 Plus Platinum" }), 11_000);
    const gold = { ...psu, part: { ...psu.part, specs: { ...psu.part.specs, efficiency: "80 Plus Gold" } } as Part };
    expect(cheaper([cpu, board, ram, ssd, gpu, gold, pcCase, cooler], [platinum])).toHaveLength(1);
  });

  it("behält die Farbe und fügt keine Beleuchtung hinzu", () => {
    const white = { ...ramCandidate(30_000), part: { ...ramCandidate(30_000).part, color: "white" as const } };
    const lit = { ...ramCandidate(30_000), part: { ...ramCandidate(30_000).part, lighting: true } };
    const unsure = { ...ramCandidate(30_000), part: { ...ramCandidate(30_000).part, lighting: null } };
    for (const candidate of [white, lit, unsure]) expect(cheaper(base, [candidate])).toEqual([]);

    const glowing = { ...ram, part: { ...ram.part, lighting: true } };
    expect(cheaper([cpu, board, glowing, ssd, gpu, psu, pcCase, cooler], [lit])).toHaveLength(1);
  });

  it("macht den Build nicht schlechter", () => {
    // Ohne bestätigtes BIOS käme ein Hinweis dazu.
    expect(cheaper(base, [boardCandidate(10_000, { biosConfirmedCpus: [] })])).toEqual([]);
    // Ohne Grafikkarte braucht es einen erfassten Bildausgang.
    const headless = base.filter((entry) => entry !== gpu);
    expect(cheaper(headless, [boardCandidate(10_000, { videoOutputs: null })])).toEqual([]);
    expect(cheaper(headless, [boardCandidate(10_000)])).toHaveLength(1);
  });

  it("zählt Mengen mit", () => {
    const items = build().map((line) => (line.slug === "ssd" ? { ...line, quantity: 2 } : line));
    const small = item("ssd-2", part("ssd"), 19_000);
    expect(cheaperSwaps(items, [...base, small], [shop])).toEqual([{ from: "ssd", to: "ssd-2", savingRappen: 2_000 }]);
  });

  it("schlägt nichts vor, wenn ein Teil des Builds nicht vorliegt", () => {
    expect(cheaperSwaps([{ slug: "fehlt", quantity: 1 }, ...build()], [...base, ramCandidate(1_000)], [shop])).toEqual(
      [],
    );
  });
});

const problem = (current: CatalogEntry[], id: string) =>
  checkCompatibility(current.map(({ part }) => ({ part, quantity: 1 }))).find((result) => result.id === id)!;
const fix = (current: CatalogEntry[], id: string, candidates: CatalogEntry[]) =>
  fixSwaps(problem(current, id), build(current), [...current, ...candidates], [shop]);

describe("Beheben", () => {
  const intel = item("cpu", part("cpu", { socket: "LGA1851" }), 30_000);
  const wrong = [intel, ...base.slice(1)];

  it("nimmt je Kategorie das günstigste Teil, auch wenn es mehr kostet", () => {
    const candidates = [
      boardCandidate(32_000, { socket: "LGA1851", biosConfirmedCpus: [] }),
      { ...item("board-3", part("motherboard", { socket: "LGA1851" }), 35_000) },
      item("cpu-2", part("cpu"), 35_000),
    ];
    const coolers = item("cooler", part("cooler", { sockets: ["AM5", "LGA1851"] }), 8_000);
    const current = [...wrong.slice(0, -1), coolers];
    expect(fix(current, "cpu-socket", candidates)).toEqual([
      { from: "board", to: "board-2", savingRappen: -12_000 },
      { from: "cpu", to: "cpu-2", savingRappen: -5_000 },
    ]);
  });

  it("schlägt nichts vor, was neue Probleme bringt", () => {
    // Das neue Board würde die Prüfung der Speichersteckplätze offen lassen.
    expect(fix(wrong, "cpu-socket", [boardCandidate(20_000, { socket: "LGA1851", ramSlots: null })])).toEqual([]);
    // Ein bestehendes Problem, hier der Kühler ohne Halterung für LGA1851, blockiert den Tausch nicht.
    expect(fix(wrong, "cpu-socket", [boardCandidate(20_000, { socket: "LGA1851" })])).toHaveLength(1);
  });

  it("behebt Platzprobleme", () => {
    const long = item("gpu", part("gpu", {}, { lengthMm: 360 }), 90_000);
    const current = [cpu, board, ram, ssd, long, psu, pcCase, cooler];
    const candidates = [
      item("case-2", part("case", { maxGpuLengthMm: 350 }), 5_000),
      item("case-3", part("case", { maxGpuLengthMm: 370 }), 15_000),
      item("gpu-2", part("gpu"), 95_000),
    ];
    expect(fix(current, "gpu-length", candidates)).toEqual([
      { from: "case", to: "case-3", savingRappen: -3_000 },
      { from: "gpu", to: "gpu-2", savingRappen: -5_000 },
    ]);
  });

  it("füllt Lücken in den Angaben nur mit bekannten Teilen", () => {
    const unknown = item("case", part("case", { maxGpuSlots: null }), 12_000);
    const current = [cpu, board, ram, ssd, gpu, psu, unknown, cooler];
    const candidates = [item("case-2", part("case", { maxGpuSlots: null }), 5_000), item("case-3", part("case"), 13_000)];
    expect(fix(current, "gpu-slots", candidates)).toEqual([{ from: "case", to: "case-3", savingRappen: -1_000 }]);
  });

  it("tauscht nur Teile, die im Build sind", () => {
    const without = [item("cpu", part("cpu", { integratedGraphics: false }), 30_000), ...base.slice(1)].filter(
      (entry) => entry !== gpu,
    );
    const candidates = [item("gpu-2", part("gpu"), 50_000), item("cpu-2", part("cpu"), 31_000)];
    expect(fix(without, "graphics", candidates)).toEqual([{ from: "cpu", to: "cpu-2", savingRappen: -1_000 }]);
  });

  it("bevorzugt bekannte Gesamtpreise", () => {
    const long = item("gpu", part("gpu", {}, { lengthMm: 360 }), 90_000);
    const current = [cpu, board, ram, ssd, long, psu, pcCase, cooler];
    const candidates = [
      item("gpu-2", part("gpu"), 50_000, { shippingRappen: null }),
      item("gpu-3", part("gpu"), 95_000),
    ];
    expect(fix(current, "gpu-length", candidates)).toEqual([{ from: "gpu", to: "gpu-3", savingRappen: -5_000 }]);
  });

  it("schlägt für Hinweise und erfüllte Prüfungen nichts vor", () => {
    expect(fixSwaps(problem(base, "cpu-socket"), build(), base, [shop])).toEqual([]);
  });
});
