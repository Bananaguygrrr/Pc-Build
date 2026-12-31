/** Kleine Helfer, damit die Modelle kurz bleiben. Geometrien werden je Mass nur einmal erzeugt. */
import {
  BoxGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  Path,
  Shape,
  type BufferGeometry,
  type Material,
  type Object3D,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { Vec3 } from "./types";

const geometries = new Map<string, BufferGeometry>();

/** Erzeugt eine Geometrie je Schlüssel nur einmal. */
export function cached<T extends BufferGeometry>(key: string, make: () => T): T {
  let found = geometries.get(key);
  if (!found) geometries.set(key, (found = make()));
  return found as T;
}

export const boxGeometry = (x: number, y: number, z: number) =>
  cached(`box:${x}:${y}:${z}`, () => new BoxGeometry(x, y, z));

/** Quader mit gerundeten Kanten. `radius` darf höchstens die halbe kleinste Seite sein. */
export const roundedGeometry = (x: number, y: number, z: number, radius: number) =>
  cached(`rounded:${x}:${y}:${z}:${radius}`, () => new RoundedBoxGeometry(x, y, z, 2, Math.min(radius, x / 2, y / 2, z / 2)));

/** Zylinder entlang der Achse y. */
export const cylinderGeometry = (radius: number, height: number, segments = 24) =>
  cached(`cylinder:${radius}:${height}:${segments}`, () => new CylinderGeometry(radius, radius, height, segments));

export function group(...children: Object3D[]): Group {
  const result = new Group();
  // `add` ohne Argumente meldet einen Fehler.
  if (children.length) result.add(...children);
  return result;
}

export function mesh(geometry: BufferGeometry, material: Material, center: Vec3 = [0, 0, 0]): Mesh {
  const result = new Mesh(geometry, material);
  result.position.set(...center);
  return result;
}

/** Quader mit der Grösse `size`, Mitte bei `center`. */
export const box = (size: Vec3, center: Vec3, material: Material) => mesh(boxGeometry(...size), material, center);

export const rounded = (size: Vec3, center: Vec3, radius: number, material: Material) =>
  mesh(roundedGeometry(...size, radius), material, center);

/** Quader zwischen zwei gegenüberliegenden Ecken. */
export function span([ax, ay, az]: Vec3, [bx, by, bz]: Vec3, material: Material): Mesh {
  return box(
    [Math.abs(bx - ax), Math.abs(by - ay), Math.abs(bz - az)],
    [(ax + bx) / 2, (ay + by) / 2, (az + bz) / 2],
    material,
  );
}

/** Zylinder mit Achse `axis`, Mitte bei `center`. */
export function cylinder(
  radius: number,
  height: number,
  center: Vec3,
  material: Material,
  axis: "x" | "y" | "z" = "y",
  segments?: number,
): Mesh {
  const result = mesh(cylinderGeometry(radius, height, segments), material, center);
  if (axis === "x") result.rotation.z = Math.PI / 2;
  if (axis === "z") result.rotation.x = Math.PI / 2;
  return result;
}

/** Viele gleiche Teile (Kühlrippen, Lüftungsschlitze) als ein Zeichenaufruf. */
export function repeated(geometry: BufferGeometry, material: Material, centers: Vec3[]): InstancedMesh {
  const result = new InstancedMesh(geometry, material, centers.length);
  const matrix = new Matrix4();
  centers.forEach((center, index) => result.setMatrixAt(index, matrix.makeTranslation(...center)));
  return result;
}

/** Platte in der Ebene x/z mit gerundeten Ecken und runden Öffnungen, Dicke in y, alles mittig. */
export function panelGeometry(x: number, z: number, thickness: number, corner: number, holes: { x: number; radius: number }[] = []) {
  return cached(`panel:${JSON.stringify([x, z, thickness, corner, holes])}`, () => {
    const [a, b] = [x / 2, z / 2];
    const shape = new Shape()
      .moveTo(corner - a, -b)
      .lineTo(a - corner, -b)
      .quadraticCurveTo(a, -b, a, corner - b)
      .lineTo(a, b - corner)
      .quadraticCurveTo(a, b, a - corner, b)
      .lineTo(corner - a, b)
      .quadraticCurveTo(-a, b, -a, b - corner)
      .lineTo(-a, corner - b)
      .quadraticCurveTo(-a, -b, corner - a, -b);
    shape.holes.push(...holes.map((hole) => new Path().absarc(hole.x, 0, hole.radius, 0, Math.PI * 2, true)));
    const bevel = 1;
    return new ExtrudeGeometry(shape, {
      depth: thickness - 2 * bevel,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelOffset: -bevel,
      bevelSegments: 1,
      curveSegments: 20,
    })
      .translate(0, 0, bevel - thickness / 2)
      .rotateX(Math.PI / 2);
  });
}

/** `count` Werte mit gleichem Abstand, mittig um `center`. */
export const spread = (count: number, pitch: number, center = 0) =>
  Array.from({ length: count }, (_, i) => center + (i - (count - 1) / 2) * pitch);
