import { describe, expect, it } from "vitest";
import { labelSpots } from "./label-spots";

const rect = (category: "case" | "motherboard" | "gpu", x: number, y: number, width: number, height: number) => ({
  category,
  x,
  y,
  width,
  height,
});

describe("Beschriftung der Seitenansicht", () => {
  const names = { motherboard: "Mainboard", gpu: "Grafikkarte" };

  it("weicht aus, wenn ein anderes Teil die Ecke belegt", () => {
    const outlines = [rect("case", -20, -20, 500, 500), rect("motherboard", 0, 0, 244, 305), rect("gpu", 0, 250, 320, 100)];
    const [board, card] = labelSpots(outlines, names, 16);
    // Unten liegt die Grafikkarte auf dem Mainboard, die Beschriftung steht darum oben.
    expect(board!.y).toBeLessThan(40);
    expect(card!.y).toBeGreaterThan(320);
  });

  it("stellt die Beschriftung neben einen zu schmalen Umriss", () => {
    const [board] = labelSpots([rect("motherboard", 400, 0, 50, 305)], names, 16);
    expect(board!.x).toBeLessThan(400 - "Mainboard".length * 8);
  });

  it("bleibt unten links, wenn nichts im Weg ist, und lässt fehlende Teile weg", () => {
    const spots = labelSpots([rect("motherboard", 0, 0, 244, 305)], names, 16);
    expect(spots).toEqual([{ category: "motherboard", text: "Mainboard", x: 8, y: expect.closeTo(293.8, 0) }]);
  });
});
