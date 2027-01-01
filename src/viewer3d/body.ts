/** Welche Seite eines Modells welches Datenblatt-Mass trägt, und wie man nachmisst. */
import { Box3, InstancedMesh, Matrix4, Mesh, Vector3, type Object3D } from "three";
import type { Part } from "@/domain/types";

/** Ausdehnung in lokalen Koordinaten des Modells (siehe `types.ts`). Fehlende Masse sind frei wählbar. */
export interface Extent {
  x?: number;
  y?: number;
  z?: number;
}

export function datasheetExtent(part: Part): Extent {
  const { lengthMm, widthMm, heightMm } = part.dimensions;
  const known = (value: number | null) => value ?? undefined;
  const [l, w, h] = [known(lengthMm), known(widthMm), known(heightMm)];
  switch (part.category) {
    case "case":
    case "psu":
    case "fan":
      return { x: l, y: h, z: w };
    case "motherboard":
      return { x: w, y: l };
    case "ram":
      return { x: w, y: l, z: h };
    case "gpu":
    case "ssd":
      return { x: l, y: w, z: h };
    case "cooler":
      // Beim AIO gelten die Masse für den Radiator.
      return part.specs.kind === "aio" ? { x: l, y: h, z: w } : { x: l, y: w, z: h };
    case "cpu":
      return { x: w, y: l };
  }
}

/** Grösse des Körpers ohne Teile mit `userData.extra`, aus den Eckpunkten gemessen. */
export function bodySize(model: Object3D): Vector3 {
  model.updateMatrixWorld(true);
  const total = new Box3();
  const point = new Vector3();
  const instance = new Matrix4();
  const world = new Matrix4();
  const visit = (node: Object3D) => {
    if (node.userData.extra) return;
    if (node instanceof Mesh) {
      const position = node.geometry.getAttribute("position");
      const instances = node instanceof InstancedMesh ? node.count : 1;
      for (let i = 0; i < instances; i++) {
        world.copy(node.matrixWorld);
        if (node instanceof InstancedMesh) {
          node.getMatrixAt(i, instance);
          world.multiply(instance);
        }
        for (let v = 0; v < position.count; v++) total.expandByPoint(point.fromBufferAttribute(position, v).applyMatrix4(world));
      }
    }
    node.children.forEach(visit);
  };
  visit(model);
  return total.getSize(new Vector3());
}
