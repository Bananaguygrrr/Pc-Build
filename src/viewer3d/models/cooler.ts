/** Luftkühler und AIO-Wasserkühlungen. Koordinaten siehe `../types.ts`. */
import { CylinderGeometry, QuadraticBezierCurve3, TubeGeometry, Vector3, type BufferGeometry, type Group } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { PartOf } from "@/domain/types";
import { material, type Finish } from "../materials";
import { box, boxGeometry, cached, cylinder, cylinderGeometry, group, mesh, repeated, span } from "../shapes";
import { CPU_TOP_MM, type Vec3 } from "../types";
import { FAN_DEPTH_MM, genericFan, mountingHoles, prism, roundedOutline } from "./fan";

type Cooler = PartOf<"cooler">;
type YZ = [y: number, z: number];

const PIPE_RADIUS = 3;
/** Höhe der Heatpipes im Kühlerboden. */
const PIPE_Z = 8;
/** Länge der Schlauchanschlüsse. */
const FITTING_MM = 12;
/** Breite der Seitenleisten am Radiator, an denen die Lüfter verschraubt sind. */
const RAIL_MM = 11;

/** Pumpenmasse (x, y, z), wo der Hersteller sie nennt. */
const PUMP_SIZES: Record<string, Vec3> = { "be-quiet-silent-loop-3-360mm": [93.5, 80, 56] };

/** Mitten von `count` gleichmässig verteilten Teilen der Dicke `thickness` zwischen `from` und `to`. */
function evenly(from: number, to: number, thickness: number, count: number): number[] {
  const step = (to - from - thickness) / (count - 1);
  return Array.from({ length: count }, (_, i) => from + thickness / 2 + i * step);
}

/** Heatpipe-Schenkel: aus dem Boden heraus, gebogen und senkrecht durch die Rippen. */
function pipeGeometry([x, y]: [number, number], [toX, toY]: [number, number], bendTop: number, top: number): BufferGeometry {
  const bend = new QuadraticBezierCurve3(
    new Vector3(x, y, PIPE_Z),
    new Vector3(toX, toY, PIPE_Z),
    new Vector3(toX, toY, bendTop),
  );
  const straight = new CylinderGeometry(PIPE_RADIUS, PIPE_RADIUS, top - bendTop, 10)
    .rotateX(Math.PI / 2)
    .translate(toX, toY, (top + bendTop) / 2);
  return mergeGeometries([new TubeGeometry(bend, 8, PIPE_RADIUS, 10), straight]);
}

export function airCoolerModel(part: Cooler): Group {
  const length = part.dimensions.lengthMm ?? 150;
  const width = part.dimensions.widthMm ?? 140;
  const height = part.dimensions.heightMm ?? part.specs.heightMm ?? 160;
  const dark = part.color === "black";
  const dual = width >= 135 || length >= 140;
  const bottom = (part.specs.ramClearanceMm ?? 40) - CPU_TOP_MM;
  const finTop = height - 4;
  const pipeTop = dark ? finTop : height;

  // Zwei Lüfter: beim Doppelturm vorne und dazwischen, beim Einzelturm vorne und hinten, falls die Tiefe reicht.
  const fanCount = dual || length >= 2 * FAN_DEPTH_MM + 40 ? 2 : 1;
  const depth = (length - fanCount * FAN_DEPTH_MM) / (dual ? 2 : 1);
  const front = length / 2;
  const towers = Array.from({ length: dual ? 2 : 1 }, (_, i) => front - FAN_DEPTH_MM - depth / 2 - i * (depth + FAN_DEPTH_MM));
  const fanXs = Array.from({ length: fanCount }, (_, i) => front - FAN_DEPTH_MM / 2 - i * (depth + FAN_DEPTH_MM));
  const fanSize = [140, 120].find((size) => size <= Math.min(width, height - bottom)) ?? 92;

  const cooler = group(
    box([42, 42, 3], [0, 0, 1.5], material("copper")),
    box([40, 44, 10], [0, 0, 8], material(dark ? "darkMetal" : "fins")),
  );

  // Haltebügel quer zu den Heatpipes, mit zwei Schrauben.
  const bar: Vec3 = dual ? [12, 90, 2] : [90, 12, 2];
  cooler.add(box(bar, [0, 0, 14], material("steel")));
  for (const side of [-39, 39]) cooler.add(cylinder(4, 10, dual ? [0, side, 12] : [side, 0, 12], material("steel"), "z", 12));

  const finAt = evenly(bottom, finTop, 0.6, Math.round((finTop - bottom) / 2.6));
  // Etwas Luft zum Lüfterrahmen.
  const fin = cached(`cooler-fin:${depth}:${width}`, () => prism(roundedOutline(depth - 1, width, 5), 0.6));
  cooler.add(repeated(fin, material(dark ? "darkMetal" : "fins"), towers.flatMap((x) => finAt.map((z): Vec3 => [x, 0, z]))));

  const pipes = cached(`cooler-pipes:${part.slug}`, () => {
    const count = dual ? 6 : 4;
    const legs = Array.from({ length: count }, (_, i) => i - (count - 1) / 2).flatMap((offset, i) => {
      const stagger = i % 2 ? 1 : -1;
      return [-1, 1].map((side) =>
        dual
          ? pipeGeometry([side * 14, offset * 7], [towers[side < 0 ? 1 : 0]! + stagger * depth * 0.17, offset * width * 0.14], bottom, pipeTop)
          : pipeGeometry([offset * 8, side * 14], [offset * depth * 0.2, side * (width * 0.26 + stagger * 9)], bottom, pipeTop),
      );
    });
    return mergeGeometries(legs);
  });
  cooler.add(mesh(pipes, material(dark ? "darkMetal" : "copper")));

  // Schwarze Kühler tragen eine Abdeckung, sonst schauen die Enden der Heatpipes heraus.
  const cover = cached(`cooler-cover:${depth}:${width}`, () => prism(roundedOutline(depth - 1, width, 5), 3));
  if (dark) cooler.add(repeated(cover, material("body", part.color), towers.map((x): Vec3 => [x, 0, height - 1.5])));

  for (const x of fanXs) {
    const fan = genericFan(fanSize, { lit: part.lighting === true, color: part.color });
    fan.position.set(x, 0, (bottom + height) / 2);
    // Luftstrom von vorne nach hinten.
    fan.rotation.z = Math.PI / 2;
    cooler.add(fan);
  }
  return cooler;
}

/** Zwei Schlauchanschlüsse in Richtung x (`side` = 1 oder -1) und ihre äusseren Enden. */
function fittings(x: number, side: 1 | -1, roots: [YZ, YZ]): { model: Group; ports: [Vec3, Vec3] } {
  const model = group();
  const end = ([y, z]: YZ): Vec3 => [x + side * FITTING_MM, y, z];
  for (const [y, z] of roots) {
    model.add(
      cylinder(7, 5, [x + side * 2, y, z], material("darkMetal"), "x", 16),
      cylinder(5, FITTING_MM, [x + (side * FITTING_MM) / 2, y, z], material("steel"), "x", 16),
    );
  }
  model.userData.extra = true;
  return { model, ports: [end(roots[0]), end(roots[1])] };
}

function pumpModel(part: Cooler) {
  const [x, y, height] = PUMP_SIZES[part.slug] ?? [80, 80, 55];
  const block = cached(`pump-block:${x}:${y}`, () => prism(roundedOutline(x, y, 12), 1));
  const cover = cached(`pump-cover:${x}:${y}`, () => prism(roundedOutline(x - 6, y - 6, 10), 1));
  const slab = (geometry: BufferGeometry, from: number, to: number, finish: Finish) => {
    const result = mesh(geometry, material(finish, part.color), [0, 0, (from + to) / 2]);
    result.scale.z = to - from;
    return result;
  };
  // Hoch am Gehäuse, damit die Schläuche über hohem Arbeitsspeicher abgehen.
  const { model: ends, ports } = fittings(x / 2, 1, [[14, height - 14], [-14, height - 14]]);
  const pump = group(
    box([44, 44, 4], [0, 0, 2], material("copper")),
    slab(cover, 4, 10, "darkMetal"),
    slab(block, 10, height - 7, "plastic"),
    // Schmale Fuge zwischen Gehäuse und Deckel.
    slab(cover, height - 7, height - 5, "darkMetal"),
    slab(block, height - 5, height - 0.6, "body"),
    cylinder(26, 1.2, [0, 0, height - 0.6], material("darkMetal"), "z", 40),
    ends,
  );
  // Lichtring um die Scheibe auf dem Deckel.
  if (part.lighting) pump.add(cylinder(28, 1, [0, 0, height - 0.8], material("light"), "z", 40));
  return { pump, pumpPorts: ports };
}

function radiatorModel(part: Cooler) {
  const radiatorMm = part.specs.radiatorMm ?? 360;
  const fanSize = radiatorMm % 140 === 0 ? 140 : 120;
  const fanCount = radiatorMm / fanSize;
  const length = part.dimensions.lengthMm ?? radiatorMm + 37;
  const width = part.dimensions.widthMm ?? fanSize;
  const thickness = part.dimensions.heightMm ?? 27;
  const shell = material("body", part.color);
  const metal = material("darkMetal");

  const middle = -thickness / 2;
  const core = radiatorMm / 2;
  const railInner = width / 2 - RAIL_MM;
  const { model: ends, ports } = fittings(-length / 2, -1, [[middle, 18], [middle, -18]]);
  const radiator = group(ends);
  for (const side of [-1, 1]) {
    radiator.add(
      span([side * core, -thickness, -width / 2], [(side * length) / 2, 0, width / 2], shell),
      span([-core, 0.8 - thickness, side * railInner], [core, -0.8, (side * width) / 2], shell),
    );
  }
  radiator.add(
    // Flache Wasserkanäle der Länge nach, dazwischen feine Rippen.
    repeated(boxGeometry(radiatorMm, thickness - 4, 2), metal, evenly(-railInner, railInner, 2, 11).map((z): Vec3 => [0, middle, z])),
    repeated(boxGeometry(0.5, thickness - 5, 2 * railInner), metal, evenly(-core, core, 0.5, radiatorMm / 3).map((x): Vec3 => [x, middle, 0])),
  );

  const fanXs = evenly(-core, core, fanSize, fanCount);
  const screws = fanXs.flatMap((x) => mountingHoles(fanSize).map(([dx, z]): Vec3 => [x + dx, -0.5, z]));
  radiator.add(repeated(cylinderGeometry(3, 1, 10), material("steel"), screws));
  for (const x of fanXs) {
    const fan = genericFan(fanSize, { lit: part.lighting === true, color: part.color });
    fan.position.set(x, -thickness - FAN_DEPTH_MM / 2, 0);
    fan.userData.extra = true;
    radiator.add(fan);
  }
  return { radiator, radiatorPorts: ports };
}

export function aioModel(part: Cooler): { pump: Group; radiator: Group; pumpPorts: [Vec3, Vec3]; radiatorPorts: [Vec3, Vec3] } {
  return { ...pumpModel(part), ...radiatorModel(part) };
}
