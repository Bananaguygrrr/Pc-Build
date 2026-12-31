import { Box3, Vector3, type Object3D } from "three";
import { describe, expect, it } from "vitest";
import { parts } from "@/data/seed/parts";
import { bodySize } from "../body";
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
    expect(min.y).toBeCloseTo(-part.dimensions.heightMm! - 25, 3);
  });

  it.each(aios)("$slug: Pumpe steht auf dem Prozessor, Anschlüsse liegen aussen", (part) => {
    const { pump, pumpPorts, radiatorPorts } = aioModel(part);
    const size = bodySize(pump);
    expect(bounds(pump).min.z).toBeCloseTo(0, 3);
    expect(size.y).toBeCloseTo(80, 3);
    expect(triangles(pump)).toBeLessThan(MAX_TRIANGLES);
    for (const port of pumpPorts) {
      expect(port[0]).toBeGreaterThan(size.x / 2);
      expect(port[2]).toBeGreaterThan(0);
      expect(port[2]).toBeLessThan(size.z);
    }
    for (const port of radiatorPorts) {
      expect(port[0]).toBeLessThan(-part.dimensions.lengthMm! / 2);
      expect(port[1]).toBeCloseTo(-part.dimensions.heightMm! / 2, 3);
      expect(Math.abs(port[2])).toBeLessThan(part.dimensions.widthMm! / 2);
    }
    for (const [a, b] of [pumpPorts, radiatorPorts]) expect(new Vector3(...a).distanceTo(new Vector3(...b))).toBeGreaterThan(20);
  });
});
