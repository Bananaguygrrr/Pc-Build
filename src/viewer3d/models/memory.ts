/** RAM-Riegel und M.2-SSD. */
import { ExtrudeGeometry, Shape, type Group } from "three";
import type { PartOf } from "@/domain/types";
import { material } from "../materials";
import { box, boxGeometry, cached, group, mesh, repeated, rounded, span } from "../shapes";
import type { Vec3 } from "../types";

const RAM_NOMINAL = { thickness: 7, length: 133, height: 35 };
const RAM_PCB_MM = 1.3;
/** Unterkante des Kühlblechs, knapp über dem Steckplatz. */
const SPREADER_BOTTOM_MM = 9;
const LIGHT_BAR_MM = 7;
/** Kerbe der Kontaktleiste, leicht neben der Mitte. */
const RAM_NOTCH = { from: -3.6, to: -1 };

/** Kühlblech mit schrägen Ecken und tieferen Schultern. Umriss in y/z, Dicke in +x ab 0. */
function spreaderGeometry(length: number, top: number, thickness: number): ExtrudeGeometry {
  return cached(`ram-spreader:${length}:${top}:${thickness}`, () => {
    const end = length / 2;
    const shape = new Shape()
      .moveTo(-end, SPREADER_BOTTOM_MM)
      .lineTo(end, SPREADER_BOTTOM_MM)
      .lineTo(end, top - 6)
      .lineTo(end - 4, top - 2.5)
      .lineTo(end - 30, top - 2.5)
      .lineTo(end - 34, top)
      .lineTo(-end + 34, top)
      .lineTo(-end + 30, top - 2.5)
      .lineTo(-end + 4, top - 2.5)
      .lineTo(-end, top - 6) as Shape;
    return new ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false }).rotateX(Math.PI / 2).rotateZ(Math.PI / 2);
  });
}

/** Ein einzelner Riegel. Ursprung Slotmitte auf der Platine. */
export function ramModel(part: PartOf<"ram">): Group {
  const { dimensions, specs, color, lighting } = part;
  const thickness = dimensions.widthMm ?? RAM_NOMINAL.thickness;
  const length = dimensions.lengthMm ?? RAM_NOMINAL.length;
  const height = dimensions.heightMm ?? specs.heightMm ?? RAM_NOMINAL.height;
  const top = lighting ? height - LIGHT_BAR_MM + 1 : height;
  const finish = material("body", color);
  const pcb = material("pcb");

  const side = thickness / 2;
  const rib = 0.4;
  const plate = side - RAM_PCB_MM / 2 - rib;
  const geometry = spreaderGeometry(length - 1, top, plate);
  const middle = (SPREADER_BOTTOM_MM + top) / 2;

  const contacts: Vec3[] = [];
  for (let y = -length / 2 + 4; y <= length / 2 - 4; y += 1.7) {
    if (y < RAM_NOTCH.from - 0.6 || y > RAM_NOTCH.to + 0.6) contacts.push([0, y, 2]);
  }

  const result = group(
    span([-RAM_PCB_MM / 2, -length / 2, 0], [RAM_PCB_MM / 2, RAM_NOTCH.from, 5], pcb),
    span([-RAM_PCB_MM / 2, RAM_NOTCH.to, 0], [RAM_PCB_MM / 2, length / 2, 5], pcb),
    span([-RAM_PCB_MM / 2, -length / 2, 5], [RAM_PCB_MM / 2, length / 2, top - 6], pcb),
    repeated(boxGeometry(RAM_PCB_MM + 0.1, 1.1, 3), material("gold"), contacts),
    mesh(geometry, finish, [RAM_PCB_MM / 2, 0, 0]),
    mesh(geometry, finish, [-RAM_PCB_MM / 2 - plate, 0, 0]),
    // Steg, der beide Bleche oben verbindet.
    box([RAM_PCB_MM, length - 69, 3], [0, 0, top - 1.5], finish),
    // Rippen auf beiden Seiten, in der Mitte bleibt eine glatte Fläche.
    repeated(
      boxGeometry(thickness, 1.6, top - SPREADER_BOTTOM_MM - 10),
      finish,
      [38, 42, 46, 50, 54].flatMap((y): Vec3[] => [
        [0, y, middle - 1],
        [0, -y, middle - 1],
      ]),
    ),
    box([thickness, 48, 9], [0, 0, middle], finish),
  );
  if (lighting) {
    result.add(rounded([thickness - 1, length - 3, LIGHT_BAR_MM], [0, 0, height - LIGHT_BAR_MM / 2], 1.5, material("light")));
  }
  return result;
}

const SSD_NOMINAL = { length: 80, width: 22, height: 2.3 };
const SSD_PCB_MM = 0.8;
/** Kerbe des M-Schlüssels. */
const M_KEY = { from: 5.5, to: 6.7, depth: 3.5 };

/** M.2-Platine mit Kerbe am Stecker und halbrunder Aussparung für die Schraube. */
function ssdPcbGeometry(length: number, width: number): ExtrudeGeometry {
  return cached(`ssd-pcb:${length}:${width}`, () => {
    const y = width / 2;
    const shape = new Shape()
      .moveTo(0, -y + 1)
      .lineTo(M_KEY.depth, -y + 1)
      .lineTo(M_KEY.depth, -y)
      .lineTo(length, -y)
      .lineTo(length, -1.75)
      .absarc(length, 0, 1.75, -Math.PI / 2, Math.PI / 2, true)
      .lineTo(length, y)
      .lineTo(M_KEY.depth, y)
      .lineTo(M_KEY.depth, y - 1)
      .lineTo(0, y - 1)
      .lineTo(0, M_KEY.to)
      .lineTo(M_KEY.depth, M_KEY.to)
      .lineTo(M_KEY.depth, M_KEY.from)
      .lineTo(0, M_KEY.from) as Shape;
    return new ExtrudeGeometry(shape, { depth: SSD_PCB_MM, bevelEnabled: false, curveSegments: 8 });
  });
}

/** Ursprung an der Steckerseite auf der Platine. */
export function ssdModel(part: PartOf<"ssd">): Group {
  const { dimensions, specs } = part;
  const length = dimensions.lengthMm ?? specs.m2LengthMm ?? SSD_NOMINAL.length;
  const width = dimensions.widthMm ?? SSD_NOMINAL.width;
  const height = dimensions.heightMm ?? SSD_NOMINAL.height;
  const chip = material("chip");

  const contacts: Vec3[] = [];
  for (let y = -width / 2 + 2; y <= width / 2 - 2; y += 1) {
    if (y < M_KEY.from - 0.4 || y > M_KEY.to + 0.4) contacts.push([1.6, y, SSD_PCB_MM]);
  }
  const on = (x: number, y: number, size: [number, number], top: number, finish = chip) =>
    box([size[0], size[1], top - SSD_PCB_MM], [x, y, (top + SSD_PCB_MM) / 2], finish);

  const nand = length * 0.2;
  return group(
    mesh(ssdPcbGeometry(length, width), material("pcb")),
    repeated(boxGeometry(2.6, 0.6, 0.1), material("gold"), contacts),
    // Controller, Zwischenspeicher und zwei Speicherchips.
    on(length * 0.2, 1, [11, 14], height - 0.4, material("darkMetal")),
    on(length * 0.36, 0, [9, 14], height - 0.6),
    on(length * 0.55, 0, [nand, 18], height),
    on(length * 0.8, 0, [nand, 18], height),
    repeated(
      boxGeometry(1.4, 0.8, 0.6),
      material("copper"),
      [6.5, 9, 11.5, 14, 16.5, 19, 21.5].map((x): Vec3 => [x, -8.5, SSD_PCB_MM + 0.3]),
    ),
  );
}
