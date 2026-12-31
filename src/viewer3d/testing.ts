/** Prüfungen für Tests: Grösse nach Datenblatt und Anzahl Dreiecke. */
import { InstancedMesh, Mesh, type Object3D } from "three";
import { expect } from "vitest";
import type { Part } from "@/domain/types";
import { bodySize, datasheetExtent } from "./body";

export const TOLERANCE_MM = 2;
/** Obergrenze je Teil, damit ein ganzer Build auf dem Handy flüssig bleibt. */
export const MAX_TRIANGLES = 30_000;

/** Anzahl Dreiecke eines Modells, Instanzen mitgezählt. */
export function triangles(model: Object3D): number {
  let total = 0;
  model.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    const { index } = node.geometry;
    const vertices = index ? index.count : node.geometry.getAttribute("position").count;
    total += (vertices / 3) * (node instanceof InstancedMesh ? node.count : 1);
  });
  return total;
}

export function expectDatasheetSize(model: Object3D, part: Part) {
  const size = bodySize(model);
  for (const [axis, mm] of Object.entries(datasheetExtent(part))) {
    if (mm === undefined) continue;
    const measured = size[axis as "x" | "y" | "z"];
    // Bei einer Abweichung zeigt die Meldung Teil, Achse und gemessenes Mass.
    expect([part.slug, axis, Math.abs(measured - mm) <= TOLERANCE_MM ? mm : Math.round(measured * 10) / 10]).toEqual([
      part.slug,
      axis,
      mm,
    ]);
  }
}
