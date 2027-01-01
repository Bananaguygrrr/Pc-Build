import { Box3 } from "three";
import { describe, expect, it } from "vitest";
import { parts } from "@/data/seed/parts";
import { expectDatasheetSize, MAX_TRIANGLES, triangles } from "../testing";
import { ramModel, ssdModel } from "./memory";

const kits = parts.filter((part) => part.category === "ram");
const ssds = parts.filter((part) => part.category === "ssd");

describe("RAM-Riegel", () => {
  it.each(kits)("$slug hat die Masse aus dem Datenblatt", (part) => {
    const model = ramModel(part);
    expectDatasheetSize(model, part);
    expect(triangles(model)).toBeLessThan(MAX_TRIANGLES);
    const { min, max } = new Box3().setFromObject(model);
    expect(min.z).toBeCloseTo(0);
    // Ohne Dicke in den Daten wäre die Riegelbreite 7 mm.
    expect(max.x - min.x).toBeCloseTo(part.dimensions.widthMm ?? 7);
    expect(max.x + min.x).toBeCloseTo(0);
    expect(max.y + min.y).toBeCloseTo(0);
  });
});

describe("M.2-SSD", () => {
  it.each(ssds)("$slug hat die Masse aus dem Datenblatt", (part) => {
    const model = ssdModel(part);
    expectDatasheetSize(model, part);
    expect(triangles(model)).toBeLessThan(MAX_TRIANGLES);
    const { min, max } = new Box3().setFromObject(model);
    expect(min.x).toBeCloseTo(0);
    expect(min.z).toBeCloseTo(0);
    expect(max.y + min.y).toBeCloseTo(0);
  });
});
