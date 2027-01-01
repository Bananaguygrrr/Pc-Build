import { Box3, Mesh, Vector3, type Object3D } from "three";
import { describe, expect, it } from "vitest";
import { parts } from "@/data/seed/parts";
import { radiatorWithFansMm } from "@/domain/mounts";
import { bodySize } from "../body";
import { material } from "../materials";
import { expectDatasheetSize, MAX_TRIANGLES, triangles } from "../testing";
import { CPU_TOP_MM } from "../types";
import { airCoolerModel, aioModel } from "./cooler";

const coolers = parts.filter((part) => part.category === "cooler");
const airCoolers = coolers.filter((part) => part.specs.kind === "air");
const aios = coolers.filter((part) => part.specs.kind === "aio");

const bounds = (model: Object3D) => new Box3().setFromObject(model, true);

describe("Luftkühler", () => {
  it.each(airCoolers)("$slug hat die Masse aus dem Datenblatt", (part) => {
    const model = airCoolerModel(part);
    expectDatasheetSize(model, part);
    expect(triangles(model)).toBeLessThan(MAX_TRIANGLES);
    const { min, max } = bounds(model);
    expect(min.z).toBeCloseTo(0, 1);
    expect(Math.abs(min.x + max.x)).toBeLessThan(2);
    expect(Math.abs(min.y + max.y)).toBeLessThan(2);
  });

  it.each(airCoolers)("$slug lässt den Platz für die RAM-Riegel frei", (part) => {
    const lowest = (part.specs.ramClearanceMm ?? 40) - CPU_TOP_MM;
    // Der nächste Riegel beginnt gut 60 mm neben der Sockelmitte, Boden und Bügel enden vorher.
    const overRam = airCoolerModel(part).children.map(bounds).filter(({ max }) => max.x > 50);
    expect(overRam.length).toBeGreaterThan(0);
    for (const { min } of overRam) expect(min.z).toBeGreaterThanOrEqual(lowest - 0.01);
  });
});

describe("AIO", () => {
  it.each(aios)("$slug: Radiator nach Datenblatt, Lüfter darunter", (part) => {
    const { radiator } = aioModel(part);
    expectDatasheetSize(radiator, part);
    expect(triangles(radiator)).toBeLessThan(MAX_TRIANGLES);
    const { min, max } = bounds(radiator);
    expect(max.y).toBeCloseTo(0, 3);
    expect(min.y).toBeCloseTo(-radiatorWithFansMm(part)!, 3);
  });

  it.each([
    // Gehäuse der Pumpe (x, y, z) und Breite samt Anschlüssen.
    ["arctic-liquid-freezer-iii-pro-360-a-rgb-schwarz", [91, 91, 68.5], 108.5],
    ["be-quiet-silent-loop-3-360mm", [93.5, 80, 56], 105.5],
  ] as const)("%s: Pumpe steht in den Massen des Herstellers auf dem Prozessor", (slug, size, withFittings) => {
    const { pump } = aioModel(aios.find((part) => part.slug === slug)!);
    const body = bodySize(pump);
    expect([body.x, body.y, body.z].map((mm) => Math.round(mm * 10) / 10)).toEqual(size);
    expect(bounds(pump).getSize(new Vector3()).x).toBeCloseTo(withFittings, 1);
    expect(bounds(pump).min.z).toBeCloseTo(0, 3);
    expect(triangles(pump)).toBeLessThan(MAX_TRIANGLES);
  });

  it.each([
    ["be-quiet-silent-loop-3-360mm", true, false],
    ["arctic-liquid-freezer-iii-pro-360-a-rgb-schwarz", false, true],
  ] as const)("%s: leuchtet nur dort, wo das Original leuchtet", (slug, pumpLit, fansLit) => {
    const { pump, radiator } = aioModel(aios.find((part) => part.slug === slug)!);
    const lit = [pump, radiator].map((model) => {
      let found = false;
      model.traverse((node) => (found ||= node instanceof Mesh && node.material === material("light")));
      return found;
    });
    expect(lit).toEqual([pumpLit, fansLit]);
  });

  it.each(aios)("$slug: Anschlüsse liegen aussen an der Pumpe und am Endtank des Radiators", (part) => {
    const { pump, pumpPorts, radiatorPorts } = aioModel(part);
    const size = bodySize(pump);
    for (const port of pumpPorts) {
      expect(port[0]).toBeGreaterThan(size.x / 2);
      expect(port[2]).toBeGreaterThan(0);
      expect(port[2]).toBeLessThan(size.z);
    }
    const { lengthMm, widthMm, heightMm } = part.dimensions;
    for (const [x, y, z] of radiatorPorts) {
      // Neben den Lüftern, zur Lüfterseite heraus und innerhalb der Länge aus dem Datenblatt.
      expect(x).toBeLessThan(-part.specs.radiatorMm! / 2);
      expect(x).toBeGreaterThan(-lengthMm! / 2);
      expect(y).toBeLessThan(-heightMm!);
      expect(Math.abs(z)).toBeLessThan(widthMm! / 2);
    }
    for (const [a, b] of [pumpPorts, radiatorPorts]) expect(new Vector3(...a).distanceTo(new Vector3(...b))).toBeGreaterThan(20);
  });
});
