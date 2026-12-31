import { InstancedMesh } from "three";
import { describe, expect, it } from "vitest";
import { parts } from "@/data/seed/parts";
import type { PartOf } from "@/domain/types";
import { MAX_TRIANGLES, expectDatasheetSize, triangles } from "../testing";
import { gpuModel } from "./gpu";

const cards = parts.filter((part): part is PartOf<"gpu"> => part.category === "gpu");
const fanCount = (card: PartOf<"gpu">) => {
  const hubs = gpuModel(card).getObjectByName("hubs");
  return hubs instanceof InstancedMesh ? hubs.count : 0;
};

describe("Grafikkarte", () => {
  it.each(cards)("$slug hat Datenblatt-Masse und wenig Dreiecke", (card) => {
    const model = gpuModel(card);
    expectDatasheetSize(model, card);
    expect(triangles(model)).toBeLessThan(MAX_TRIANGLES);
  });

  it.each(cards)("$slug hat die Stromstecker nach Datenblatt und leuchtet nur mit Beleuchtung", (card) => {
    const model = gpuModel(card);
    const sockets = model.children.filter((child) => child.name === "power");
    expect(sockets).toHaveLength((card.specs.pcie12v2x6 ?? 0) + (card.specs.pcie8Pin ?? 0));
    expect(model.getObjectByName("light") !== undefined).toBe(card.lighting === true);
  });

  it("hat ab 270 mm Länge drei Lüfter, sonst zwei", () => {
    const withLength = (lengthMm: number) => {
      const card = cards[0]!;
      return fanCount({ ...card, dimensions: { ...card.dimensions, lengthMm } });
    };
    expect([withLength(236), withLength(269), withLength(270), withLength(330)]).toEqual([2, 2, 3, 3]);
  });
});
