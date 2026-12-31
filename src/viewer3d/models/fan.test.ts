import { describe, expect, it } from "vitest";
import { parts } from "@/data/seed/parts";
import { bodySize } from "../body";
import { expectDatasheetSize, triangles } from "../testing";
import { fanModel, genericFan } from "./fan";

describe("Lüfter", () => {
  it.each(parts.filter((part) => part.category === "fan"))("$slug hat die Masse aus dem Datenblatt", (part) => {
    const model = fanModel(part);
    expectDatasheetSize(model, part);
    // Ein Build kann zehn und mehr Lüfter haben.
    expect(triangles(model)).toBeLessThan(5_000);
  });

  it.each([120, 140])("%i mm bleibt auch mit Licht in seinem Quader", (sizeMm) => {
    const size = bodySize(genericFan(sizeMm, { lit: true, color: "white" }));
    expect(size.x).toBeCloseTo(sizeMm, 3);
    expect(size.y).toBeCloseTo(25, 3);
    expect(size.z).toBeCloseTo(sizeMm, 3);
  });
});
