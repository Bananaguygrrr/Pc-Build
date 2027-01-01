/** Ersatz ohne 3D: die Umrisse aller Teile von der Seite, also wie durchs Seitenfenster. */
import { Box3, type Group, type Object3D } from "three";
import type { PartData } from "./assemble";

export interface Outline extends PartData {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Zuerst das Gehäuse, dann von hinten nach vorne, damit nähere Teile oben liegen. SVG zählt y nach unten. */
export function sideView(scene: Group): Outline[] {
  scene.updateMatrixWorld(true);
  return scene.children
    .flatMap((child) => {
      const object = child.children[0]!;
      // Schläuche zwischen zwei Teilen würden als gemeinsamer Umriss fast das ganze Mainboard verdecken.
      const pieces: Object3D[] = object.userData.split ? object.children.filter((piece) => !piece.userData.tube) : [child];
      return pieces.map((piece) => ({ data: child.userData as PartData, box: new Box3().setFromObject(piece) }));
    })
    .sort((a, b) => Number(b.data.category === "case") - Number(a.data.category === "case") || a.box.max.z - b.box.max.z)
    .map(({ data, box }) => ({
      ...data,
      x: box.min.x,
      y: -box.max.y,
      width: box.max.x - box.min.x,
      height: box.max.y - box.min.y,
    }));
}
