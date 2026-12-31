import { describe, expect, it } from "vitest";
import { parts } from "@/data/seed/parts";
import type { PartOf } from "@/domain/types";
import { MAX_TRIANGLES, expectDatasheetSize, triangles } from "../testing";
import { psuModel } from "./psu";

const supplies = parts.filter((part): part is PartOf<"psu"> => part.category === "psu");

describe("Netzteil", () => {
  it.each(supplies)("$slug hat Datenblatt-Masse und wenig Dreiecke", (supply) => {
    const model = psuModel(supply);
    expectDatasheetSize(model, supply);
    expect(triangles(model)).toBeLessThan(MAX_TRIANGLES);
  });
});
