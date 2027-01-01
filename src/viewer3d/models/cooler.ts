/** Luftkühler und AIO-Wasserkühlungen. Koordinaten siehe `../types.ts`. */
import { CubicBezierCurve3, CylinderGeometry, TubeGeometry, Vector3, type BufferGeometry, type Group } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { radiatorWithFansMm } from "@/domain/mounts";
import type { PartOf } from "@/domain/types";
import { material, type Finish } from "../materials";
import { box, boxGeometry, cached, cylinder, cylinderGeometry, group, mesh, repeated, span } from "../shapes";
import { CPU_TOP_MM, type Vec3 } from "../types";
import { FAN_DEPTH_MM, genericFan, mountingHoles, prism, roundedOutline } from "./fan";

type Cooler = PartOf<"cooler">;

const PIPE_RADIUS = 3;
/** Höhe der Heatpipes im Kühlerboden. */
const PIPE_Z = 8;
/** Länge der Schlauchanschlüsse. */
const FITTING_MM = 12;
/** Breite der Seitenleisten am Radiator, an denen die Lüfter verschraubt sind. */
const RAIL_MM = 11;

interface Pump {
  size: Vec3;
  corner?: number;
  /** Anschlüsse als [x ab Mitte, Länge]. */
  fitting?: [from: number, length: number];
  /** Nur die Pumpe leuchtet, die Lüfter am Radiator nicht. */
  darkFans?: boolean;
}

/** Je Wasserkühlung, was der Hersteller zu Pumpe und Beleuchtung nennt. */
const PUMPS: Record<string, Pump> = {
  // ARGB hat nur der Kühlblock, die Silent Wings 4 am Radiator leuchten nicht.
  "be-quiet-silent-loop-3-360mm": { size: [93.5, 80, 56], darkFans: true },
  // Rund mit 91 mm, samt Anschlüssen 108,5 mm breit (Datenblatt S. 3). ARGB an Pumpe und Lüftern (S. 2).
  "arctic-liquid-freezer-iii-pro-360-a-rgb-schwarz": { size: [91, 91, 68.5], corner: 45, fitting: [43, 20] },
};

/** Mitten von `count` gleichmässig verteilten Teilen der Dicke `thickness` zwischen `from` und `to`. */
function evenly(from: number, to: number, thickness: number, count: number): number[] {
  if (count < 2) return count === 1 ? [(from + to) / 2] : [];
  const step = (to - from - thickness) / (count - 1);
  return Array.from({ length: count }, (_, i) => from + thickness / 2 + i * step);
}

/**
 * Heatpipe-Schenkel: oben aus dem Boden, früh hoch über die Kühlkörper neben dem Sockel, dann senkrecht durch die
 * Rippen. `rise` ist die Höhe, in der er zur Seite geht.
 */
function pipeGeometry([x, y]: [number, number], [toX, toY]: [number, number], rise: number, top: number): BufferGeometry {
  const bend = new CubicBezierCurve3(
    new Vector3(x, y, PIPE_Z),
    new Vector3(x, y, rise),
    new Vector3(toX, toY, rise - 8),
    new Vector3(toX, toY, rise + 8),
  );
  const straight = new CylinderGeometry(PIPE_RADIUS, PIPE_RADIUS, top - rise - 8, 10)
    .rotateX(Math.PI / 2)
    .translate(toX, toY, (top + rise + 8) / 2);
  return mergeGeometries([new TubeGeometry(bend, 12, PIPE_RADIUS, 10), straight]);
}

/** Darunter passt kein Turm mit stehendem Lüfter: Solche Kühler blasen von oben auf das Mainboard. */
const TOP_FLOW_BELOW_MM = 125;

function topFlowModel(part: Cooler, height: number): Group {
  const low = height < 50;
  const fanSize = low ? 92 : 120;
  const fanDepth = low ? 15 : FAN_DEPTH_MM;
  const length = part.dimensions.lengthMm ?? fanSize + 4;
  const width = part.dimensions.widthMm ?? fanSize + 4;
  const finTop = height - fanDepth - 1;
  const finBottom = Math.max(10, Math.min(finTop - 12, 24));
  const dark = part.color === "black";
  const metal = material(dark ? "darkMetal" : "fins");
  const pipe = material(dark ? "darkMetal" : "copper");

  const cooler = group(
    box([42, 42, 3], [0, 0, 1.5], material("copper")),
    box([40, 40, 7], [0, 0, 6.5], metal),
    repeated(
      boxGeometry(length, width, 0.5),
      metal,
      evenly(finBottom, finTop, 0.5, Math.max(2, Math.round((finTop - finBottom) / 2.6))).map((z): Vec3 => [0, 0, z]),
    ),
  );
  for (const x of [-14, 14]) {
    cooler.add(cylinder(PIPE_RADIUS, width - 16, [x, 0, PIPE_Z], pipe, "y", 10));
    for (const y of [8 - width / 2, width / 2 - 8])
      cooler.add(cylinder(PIPE_RADIUS, finTop - PIPE_Z, [x, y, (finTop + PIPE_Z) / 2], pipe, "z", 10));
  }
  const fan = genericFan(fanSize, { lit: part.lighting === true, color: part.color });
  fan.rotation.x = Math.PI / 2;
  fan.scale.y = fanDepth / FAN_DEPTH_MM;
  fan.position.set(0, 0, height - fanDepth / 2);
  cooler.add(fan);
  return cooler;
}

export function airCoolerModel(part: Cooler): Group {
  const height = part.dimensions.heightMm ?? part.specs.heightMm ?? 160;
  if (height < TOP_FLOW_BELOW_MM) return topFlowModel(part, height);
  const length = part.dimensions.lengthMm ?? 150;
  const width = part.dimensions.widthMm ?? 140;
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

  const rise = Math.max(bottom, 26);
  const pipes = cached(`cooler-pipes:${part.slug}`, () => {
    const count = dual ? 6 : 4;
    const legs = Array.from({ length: count }, (_, i) => i - (count - 1) / 2).flatMap((offset, i) => {
      const stagger = i % 2 ? 1 : -1;
      return [-1, 1].map((side) =>
        dual
          ? pipeGeometry(
              [side * 14, offset * 7],
              [towers[side < 0 ? 1 : 0]! + stagger * depth * 0.17, offset * width * 0.14],
              rise,
              pipeTop,
            )
          : pipeGeometry([offset * 8, side * 14], [offset * depth * 0.2, side * (width * 0.26 + stagger * 9)], rise, pipeTop),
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

/** Zwei Schlauchanschlüsse, die von `roots` aus `length` mm entlang `axis` ragen, und ihre äusseren Enden. */
function fittings(roots: [Vec3, Vec3], axis: "x" | "y", length: number): { model: Group; ports: [Vec3, Vec3] } {
  const model = group();
  const out = (root: Vec3, mm: number): Vec3 => {
    const point: Vec3 = [...root];
    point[axis === "x" ? 0 : 1] += mm;
    return point;
  };
  for (const root of roots) {
    model.add(
      cylinder(7, 5, out(root, 2 * Math.sign(length)), material("darkMetal"), axis, 16),
      cylinder(5, Math.abs(length), out(root, length / 2), material("steel"), axis, 16),
    );
  }
  model.userData.extra = true;
  return { model, ports: [out(roots[0], length), out(roots[1], length)] };
}

function pumpModel(part: Cooler) {
  const { size, corner = 12, fitting } = PUMPS[part.slug] ?? { size: [80, 80, 55] as Vec3 };
  const [x, y, height] = size;
  const [from, length] = fitting ?? [x / 2, FITTING_MM];
  const block = cached(`pump-block:${x}:${y}:${corner}`, () => prism(roundedOutline(x, y, corner), 1));
  const cover = cached(`pump-cover:${x}:${y}:${corner}`, () => prism(roundedOutline(x - 6, y - 6, corner - 2), 1));
  const slab = (geometry: BufferGeometry, from: number, to: number, finish: Finish) => {
    const result = mesh(geometry, material(finish, part.color), [0, 0, (from + to) / 2]);
    result.scale.z = to - from;
    return result;
  };
  // Hoch am Gehäuse, damit die Schläuche über hohem Arbeitsspeicher abgehen.
  const { model: ends, ports } = fittings([[from, 14, height - 14], [from, -14, height - 14]], "x", length);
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
  // Anschlüsse am Endtank neben den Lüftern, zur Lüfterseite: So bleibt der Radiator so lang wie im Datenblatt.
  const tank = -length / 2 + (length - radiatorMm) / 4;
  const { model: ends, ports } = fittings([[tank, -thickness, 18], [tank, -thickness, -18]], "y", -FITTING_MM);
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
  const screws = (y: number, height: number) => {
    const at = fanXs.flatMap((x) => mountingHoles(fanSize).map(([dx, z]): Vec3 => [x + dx, y, z]));
    return repeated(cylinderGeometry(3, height, 10), material("steel"), at);
  };
  radiator.add(screws(-0.5, 1));
  // Die Schraubenköpfe unter den Lüftern machen das Mass samt Lüftern aus, wenn der Hersteller mehr als 25 mm nennt.
  const heads = (radiatorWithFansMm(part) ?? thickness + FAN_DEPTH_MM) - thickness - FAN_DEPTH_MM;
  if (heads > 0) {
    const below = screws(-thickness - FAN_DEPTH_MM - heads / 2, heads);
    below.userData.extra = true;
    radiator.add(below);
  }
  for (const x of fanXs) {
    const lit = part.lighting === true && !PUMPS[part.slug]?.darkFans;
    const fan = genericFan(fanSize, { lit, color: part.color });
    fan.position.set(x, -thickness - FAN_DEPTH_MM / 2, 0);
    fan.userData.extra = true;
    radiator.add(fan);
  }
  return { radiator, radiatorPorts: ports };
}

export function aioModel(part: Cooler): { pump: Group; radiator: Group; pumpPorts: [Vec3, Vec3]; radiatorPorts: [Vec3, Vec3] } {
  return { ...pumpModel(part), ...radiatorModel(part) };
}
