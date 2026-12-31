/** Lüfter, einzeln und als Teil von Gehäusen, Luftkühlern und Radiatoren. Koordinaten siehe `../types.ts`. */
import { BoxGeometry, CylinderGeometry, ExtrudeGeometry, Path, Shape, Vector2, type BufferGeometry, type Group } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Color, PartOf } from "@/domain/types";
import { material } from "../materials";
import { cached, group, mesh, repeated } from "../shapes";
import type { Vec3 } from "../types";

export const FAN_DEPTH_MM = 25;
const PAD_MM = 0.4;
const FLANGE_MM = 4;
const BLADES = 9;

function arc(radius: number, segments: number, [x, y] = [0, 0], from = 0, angle = Math.PI * 2): Vector2[] {
  return Array.from({ length: segments }, (_, i) => {
    const a = from + (i / segments) * angle;
    return new Vector2(x + Math.cos(a) * radius, y + Math.sin(a) * radius);
  });
}

/** Rechteck mit gerundeten Ecken, mittig. */
export function roundedOutline(x: number, y: number, radius: number): Vector2[] {
  const [cx, cy] = [x / 2 - radius, y / 2 - radius];
  const corners: [number, number][] = [[cx, cy], [-cx, cy], [-cx, -cy], [cx, -cy]];
  // `arc` lässt den Endpunkt weg; mit 5/4 des Winkels liegt der fünfte Punkt genau auf der nächsten Seite.
  return corners.flatMap((corner, i) => arc(radius, 5, corner, (i * Math.PI) / 2, (Math.PI / 2) * (5 / 4)));
}

/** Umriss in x/y mit Löchern, entlang z ausgezogen und mittig. */
export function prism(outline: Vector2[], depth: number, holes: Vector2[][] = []): BufferGeometry {
  const shape = new Shape(outline);
  shape.holes.push(...holes.map((points) => new Path(points)));
  return new ExtrudeGeometry(shape, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2);
}

const ring = (outer: number, inner: number, height: number, segments: number) =>
  prism(arc(outer, segments), height, [arc(inner, segments)]).rotateX(Math.PI / 2);

const merge = (parts: BufferGeometry[]) => mergeGeometries(parts.map((part) => (part.index ? part.toNonIndexed() : part)));

/** Die vier Ecken eines Quadrats um den Lüfter mit dem Lochabstand 105 (120 mm) oder 124,5 (140 mm). */
export function mountingHoles(sizeMm: number): [x: number, z: number][] {
  const half = (sizeMm === 140 ? 124.5 : sizeMm * 0.875) / 2;
  return [[half, half], [-half, half], [-half, -half], [half, -half]];
}

const openingRadius = (sizeMm: number) => sizeMm / 2 - 3;
const hubRadius = (sizeMm: number) => sizeMm * 0.17;

function frameGeometry(sizeMm: number): BufferGeometry {
  const opening = openingRadius(sizeMm);
  const hub = hubRadius(sizeMm);
  const depth = FAN_DEPTH_MM - 2 * PAD_MM;
  const flange = prism(roundedOutline(sizeMm, sizeMm, 6), FLANGE_MM, [
    arc(opening, 40),
    ...mountingHoles(sizeMm).map((hole) => arc(2.2, 8, hole)),
  ]).rotateX(Math.PI / 2);
  const flangeY = (depth - FLANGE_MM) / 2;
  const strut = new BoxGeometry(opening - hub + 2, 3, 4).translate((opening + hub) / 2, depth / 2 - 2, 0);
  return merge([
    flange.clone().translate(0, -flangeY, 0),
    flange.translate(0, flangeY, 0),
    ring(opening + 2, opening, depth - 2 * FLANGE_MM, 40),
    new CylinderGeometry(hub, hub, 3, 24).translate(0, depth / 2 - 2, 0),
    ...[1, 3, 5, 7].map((i) => strut.clone().rotateY((i * Math.PI) / 4)),
  ]);
}

/** Dünnes Gitter, zu einem gepfeilten und angestellten Flügel verbogen. */
function bladeGeometry(sizeMm: number): BufferGeometry {
  const [inner, outer] = [hubRadius(sizeMm) - 1, openingRadius(sizeMm) - 3.5];
  const blade = new BoxGeometry(1, 1, 1, 5, 1, 4);
  const position = blade.getAttribute("position");
  for (let i = 0; i < position.count; i++) {
    const along = position.getX(i) + 0.5;
    const across = position.getZ(i);
    const radius = inner + along * (outer - inner);
    const angle = 0.55 * along ** 1.6 + across * (0.62 + 0.12 * along);
    const pitch = -across * (13 + 3 * along) + 5 * across * across;
    position.setXYZ(i, Math.cos(angle) * radius, pitch + position.getY(i) * 1.2 - 2, Math.sin(angle) * radius);
  }
  blade.computeVertexNormals();
  return blade;
}

function rotorGeometry(sizeMm: number): BufferGeometry {
  const hub = hubRadius(sizeMm);
  const blade = bladeGeometry(sizeMm);
  return merge([
    new CylinderGeometry(hub, hub - 1.5, 18, 24).translate(0, -2.5, 0),
    ...Array.from({ length: BLADES }, (_, i) => blade.clone().rotateY((i / BLADES) * Math.PI * 2)),
  ]);
}

export function genericFan(sizeMm: number, { lit = false, color = null }: { lit?: boolean; color?: Color | null } = {}): Group {
  const padY = (FAN_DEPTH_MM - PAD_MM) / 2;
  const pads = mountingHoles(sizeMm).flatMap(([x, z]): Vec3[] => [[x, -padY, z], [x, padY, z]]);
  const fan = group(
    mesh(cached(`fan-frame:${sizeMm}`, () => frameGeometry(sizeMm)), material("body", color)),
    // Braune Flügel im beigen Rahmen, sonst Ton in Ton.
    mesh(cached(`fan-rotor:${sizeMm}`, () => rotorGeometry(sizeMm)), color === "other" ? material("wood") : material("plastic", color)),
    repeated(cached("fan-pad", () => ring(5, 2.2, PAD_MM, 10)), material("rubber"), pads),
  );
  if (lit) {
    const opening = openingRadius(sizeMm);
    const light = cached(`fan-light:${sizeMm}`, () => ring(opening, opening - 2.5, 2, 40));
    const y = FAN_DEPTH_MM / 2 - PAD_MM - 1;
    fan.add(repeated(light, material("light"), [[0, -y, 0], [0, y, 0]]));
  }
  return fan;
}

export function fanModel(part: PartOf<"fan">): Group {
  const sizeMm = part.specs.sizeMm ?? part.dimensions.lengthMm ?? 120;
  return genericFan(sizeMm, { lit: part.lighting === true, color: part.color });
}
