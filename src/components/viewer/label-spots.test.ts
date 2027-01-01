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
    // Unten liegt die Grafikkarte auf dem Mainboard, die Beschriftung steht darum darüber.
    expect(board!.y).toBeLessThan(250);
    expect(card!.y).toBeGreaterThan(320);
  });

  it("stellt die Beschriftung neben einen zu schmalen Umriss", () => {
    const [board] = labelSpots([rect("motherboard", 400, 0, 50, 305)], names, 16);
    expect(board!.x).toBeLessThan(400 - "Mainboard".length * 8);
  });

  it("nimmt die Stelle mit der kleinsten Überdeckung, wenn keine frei ist", () => {
    // Die Lüfter belegen links die ganze Höhe und rechts alles bis auf die Mitte.
    const outlines = [
      rect("motherboard", 0, 0, 244, 305),
      rect("gpu", 0, 0, 120, 305),
      rect("gpu", 120, 0, 124, 120),
      rect("gpu", 120, 185, 124, 120),
    ];
    const [board] = labelSpots(outlines, { motherboard: "Mainboard" }, 16);
    expect(board!.x).toBeGreaterThan(120);
    expect(board!.y).toBeGreaterThan(120);
    expect(board!.y).toBeLessThan(185);
  });

  it("legt keine Schrift auf sichtbare Kanten, auch wenn dafür nur neben dem Umriss Platz ist", () => {
    // Ein Turmkühler füllt das Mainboard fast ganz aus.
    const outlines = [rect("case", 0, 0, 500, 400), rect("motherboard", 20, 20, 244, 305), rect("gpu", 30, 30, 224, 285)];
    const [board] = labelSpots(outlines, { motherboard: "Mainboard" }, 16);
    expect(board!.x).toBeGreaterThan(264);
  });

  it("nimmt als Rahmen das Gehäuse, nicht die Riser-Halterung davor", () => {
    const outlines = [rect("case", 100, 200, 180, 100), rect("case", 0, 0, 500, 400), rect("motherboard", 300, 20, 50, 305)];
    const [board] = labelSpots(outlines, { motherboard: "Mainboard" }, 16);
    expect(board!.x).not.toBe(308);
  });

  it("bleibt unten links, wenn nichts im Weg ist, und lässt fehlende Teile weg", () => {
    const spots = labelSpots([rect("motherboard", 0, 0, 244, 305)], names, 16);
    expect(spots).toEqual([{ category: "motherboard", text: "Mainboard", x: 8, y: expect.closeTo(293.8, 0) }]);
  });
});
