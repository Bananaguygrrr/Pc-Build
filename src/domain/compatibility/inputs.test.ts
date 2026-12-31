import { describe, expect, it } from "vitest";
import type { Category, Part } from "@/domain/types";
import { part } from "./fixtures";
import { checkCompatibility, estimatePower, unconfirmedInputs } from "./index";

/** Ein Mainboard und ein Gehäuse mit allen bedingten Angaben, damit jede Regel so weit wie möglich liest. */
const board = part("motherboard", { formFactor: "E-ATX", m2SataSharing: [{ slot: 0, disables: 1, mode: "any" }] }, { widthMm: 277 });
const pcCase = part("case", {
  boardForms: ["E-ATX", "ATX"],
  eAtxMaxWidthMm: 280,
  coolerHeightWithSideBracketMm: 145,
  psuLengthWithTwoTraysMm: 160,
  radiatorsWithExtraBracketMm: [360],
  topRadiatorMaxMm: 70,
  maxVerticalGpuSlots: 4,
});
const aio = part("cooler", { kind: "aio", radiatorMm: 360, heightMm: null });
const sata = { ...part("ssd", { formFactor: "2.5", protocol: "SATA", m2LengthMm: null }), slug: "test-sata" };

const BUILDS: Part[][] = [
  [part("cpu"), board, part("ram"), part("ssd"), sata, part("psu"), pcCase, part("cooler")],
  [part("cpu"), board, part("ram"), part("gpu"), part("psu"), pcCase, aio, part("fan")],
  [part("cpu"), board],
];

describe("Angaben hinter den Prüfungen", () => {
  it("führt genau die Angaben, die Regeln und Leistungsschätzung lesen", () => {
    const read = new Map<Category, Set<string>>();
    for (const build of BUILDS) {
      const items = build.map((entry) => {
        const seen = read.get(entry.category) ?? new Set<string>();
        read.set(entry.category, seen);
        const spy = <T extends object>(values: T) =>
          new Proxy(values, { get: (target, key) => (seen.add(String(key)), Reflect.get(target, key)) });
        return { part: { ...entry, specs: spy(entry.specs), dimensions: spy(entry.dimensions) } as Part, quantity: 1 };
      });
      checkCompatibility(items, { gpuVertical: true });
      estimatePower(items);
    }

    for (const entry of [...BUILDS.flat(), sata]) {
      const all = [...Object.keys(entry.specs), ...Object.keys(entry.dimensions)];
      const listed = unconfirmedInputs({ ...entry, specsSource: "https://example.com", specsUnverified: all })!;
      const used = all.filter((key) => read.get(entry.category)!.has(key));
      expect({ [entry.category]: listed }).toEqual({ [entry.category]: used });
    }
    expect([...read.keys()].sort()).toEqual(["case", "cooler", "cpu", "fan", "gpu", "motherboard", "psu", "ram", "ssd"]);
  });

  it("nennt nur unbestätigte Angaben, die eine Prüfung braucht", () => {
    const checked = { specsSource: "https://example.com" };
    const gpu = { ...part("gpu"), ...checked, specsUnverified: ["slots", "color", "lighting"] };
    expect(unconfirmedInputs(gpu)).toEqual(["slots"]);
    expect(unconfirmedInputs({ ...part("case"), ...checked, specsUnverified: [] })).toEqual([]);
    expect(unconfirmedInputs(part("psu"))).toBeNull();
  });

  it("zählt die Mainboard-Breite nur bei E-ATX", () => {
    const unconfirmed = { specsSource: "https://example.com", specsUnverified: ["formFactor", "widthMm"] };
    expect(unconfirmedInputs({ ...part("motherboard"), ...unconfirmed })).toEqual(["formFactor"]);
    expect(unconfirmedInputs({ ...board, ...unconfirmed })).toEqual(["formFactor", "widthMm"]);
  });
});
