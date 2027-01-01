/** Grafikkarte: Blende, Backplate, Platine, Kühlrippen, Haube mit Lüftern. Masse aus dem Datenblatt. */
import { BoxGeometry, InstancedMesh, Matrix4, type Group, type Object3D } from "three";
import type { PartOf } from "@/domain/types";
import { material } from "../materials";
import { box, boxGeometry, cached, cylinder, cylinderGeometry, group, mesh, panelGeometry, repeated, span, spread } from "../shapes";
import type { Vec3 } from "../types";

const NOMINAL = { length: 300, thickness: 50, height: 120 };
/** Ab dieser Länge trägt die Karte drei Lüfter. */
const THREE_FANS_FROM_MM = 270;

/** Vorder- und Rückseite der Platine. Die Backplate liegt davor. */
const PCB_BACK = -3.5;
const PCB_FRONT = -5.1;
/** Unterkante von Platine und Haube, darunter ragt nur die Steckerleiste in den Steckplatz. */
const BODY_BOTTOM = 9;
/** Tiefe der Haube mit den Lüfteröffnungen und ihres Randes. */
const SHROUD_MM = 12;
const SKIRT_MM = 23;

/** Gebogenes, angestelltes Lüfterblatt entlang +x, Drehachse y. */
function bladeGeometry(hub: number, radius: number, depth: number, blades: number) {
  return cached(`blade:${hub}:${radius}:${depth}:${blades}`, () => {
    const geometry = new BoxGeometry(1, 1.2, 1, 4, 1, 3);
    const position = geometry.getAttribute("position");
    for (let i = 0; i < position.count; i++) {
      const outward = position.getX(i) + 0.5;
      const across = position.getZ(i);
      const r = hub + outward * (radius - hub);
      const angle = across * ((1.7 * Math.PI) / blades) + 0.55 * outward;
      const y = position.getY(i) + across * depth * (1 - 0.4 * outward);
      position.setXYZ(i, r * Math.cos(angle), y, r * Math.sin(angle));
    }
    geometry.computeVertexNormals();
    return geometry;
  });
}

/** Lüfterräder mit Drehachse y, Nabendeckel nach -y. Alle Blätter sind ein Zeichenaufruf. */
export function fanRotors(centers: Vec3[], radius: number, depth: number, blades: number): Group {
  const hub = radius * 0.3;
  const wheel = new InstancedMesh(bladeGeometry(hub - 1, radius, depth - 1.2, blades), material("plastic"), centers.length * blades);
  const matrix = new Matrix4();
  centers.forEach((center, fan) => {
    for (let i = 0; i < blades; i++) {
      matrix.makeRotationY((i * 2 * Math.PI) / blades).setPosition(...center);
      wheel.setMatrixAt(fan * blades + i, matrix);
    }
  });
  wheel.name = "blades";
  const hubs = repeated(cylinderGeometry(hub, depth, 24), material("plastic"), centers);
  hubs.name = "hubs";
  const caps = centers.map(([x, y, z]): Vec3 => [x, y - depth / 2, z]);
  return group(wheel, hubs, repeated(cylinderGeometry(hub * 0.72, 1, 24), material("darkMetal"), caps));
}

/** Slotblende mit drei DisplayPort, einem HDMI und Lüftungsschlitzen. */
function bracket(thickness: number, height: number): Object3D[] {
  const ports = spread(4, 23, height / 2).map((z): Vec3 => [0, -13, z]);
  const slots = spread(Math.floor((thickness - 28) / 5), 5, -(thickness + 20) / 2);
  return [
    span([0.6, -thickness + 1, 1], [2, 0, height - 3], material("steel")),
    repeated(boxGeometry(1.4, 7.5, 18.5), material("darkMetal"), ports.map(([, y, z]) => [0.9, y, z])),
    repeated(boxGeometry(1, 5, 16), material("rubber"), ports.map(([, y, z]) => [0.5, y, z])),
    repeated(boxGeometry(1, 0.9, 9), material("gold"), ports.map(([, y, z]) => [0.45, y, z])),
    repeated(
      boxGeometry(1, 2.6, height / 3 - 8),
      material("rubber"),
      slots.flatMap((y) => spread(3, height / 3 - 4, height / 2).map((z): Vec3 => [0.9, y, z])),
    ),
  ];
}

/** Backplate mit Durchlass am Ende, dahinter sind die Kühlrippen sichtbar. */
function backplate(length: number, height: number, ventFrom: number, finish: ReturnType<typeof material>): Object3D[] {
  const [back, front] = [-0.5, -2];
  const ventTo = length - 14;
  const bars = Math.floor((ventTo - ventFrom) / 13);
  const pitch = (ventTo - ventFrom) / (bars + 1);
  const chip = ventFrom * 0.55;
  const screws = [
    ...[chip - 26, chip + 26].flatMap((x) => [height / 2 - 26, height / 2 + 26].map((z) => [x, z] as const)),
    ...[10, ventFrom - 8, length - 7].flatMap((x) => [BODY_BOTTOM + 7, height - 7].map((z) => [x, z] as const)),
  ];
  return [
    span([2, front, BODY_BOTTOM], [ventFrom, back, height], finish),
    span([ventTo, front, BODY_BOTTOM], [length, back, height], finish),
    span([ventFrom, front, BODY_BOTTOM], [ventTo, back, BODY_BOTTOM + 14], finish),
    span([ventFrom, front, height - 14], [ventTo, back, height], finish),
    repeated(
      boxGeometry(3, 1.5, height - BODY_BOTTOM - 28),
      finish,
      spread(bars, pitch, (ventFrom + ventTo) / 2).map((x) => [x, (back + front) / 2, (height + BODY_BOTTOM) / 2]),
    ),
    repeated(cylinderGeometry(2.4, 1, 10), material("steel"), screws.map(([x, z]) => [x, -0.5, z])),
  ];
}

/** Platine mit den Kontakten einer x16-Steckerleiste auf beiden Seiten. */
function board(end: number, height: number): Object3D[] {
  const middle = (PCB_BACK + PCB_FRONT) / 2;
  // Kontakte von 45 bis 134 mm, die Kerbe sitzt nach dem elften.
  const contacts = spread(44, 2, 89.5).filter((_, i) => i !== 6);
  return [
    span([2, PCB_FRONT, BODY_BOTTOM - 1], [end, PCB_BACK, height - 8], material("pcb")),
    span([45, PCB_FRONT, 0], [56.5, PCB_BACK, BODY_BOTTOM - 1], material("pcb")),
    span([58.5, PCB_FRONT, 0], [134, PCB_BACK, BODY_BOTTOM - 1], material("pcb")),
    repeated(boxGeometry(1.3, PCB_BACK - PCB_FRONT + 0.3, 6), material("gold"), contacts.map((x) => [x, middle, 4])),
  ];
}

/** Stromstecker nach +z, je Eintrag mit Spaltenzahl und Raster der zwei Pinreihen. */
function powerSockets(sockets: { x: number; columns: number; pitch: number }[], top: number): Object3D[] {
  return sockets.flatMap(({ x, columns, pitch }) => {
    const y = PCB_FRONT - pitch - 1;
    const pins = spread(columns, pitch, x).flatMap((px) => spread(2, pitch, y).map((py): Vec3 => [px, py, top]));
    const socket = group(
      box([columns * pitch + 2, 2 * pitch + 2, 16], [x, y, top - 8], material("slot")),
      repeated(boxGeometry(pitch * 0.76, pitch * 0.76, 0.4), material("rubber"), pins),
      repeated(boxGeometry(0.9, 0.9, 1), material("gold"), pins),
    );
    socket.name = "power";
    return socket;
  });
}

/** Kühlrippen quer zur Länge zwischen zwei Ecken. */
function fins([ax, ay, az]: Vec3, [bx, by, bz]: Vec3): InstancedMesh {
  const pitch = 3.2;
  const count = Math.floor((bx - ax) / pitch);
  return repeated(
    boxGeometry(0.8, by - ay, bz - az),
    material("fins"),
    spread(count, pitch, (ax + bx) / 2).map((x) => [x, (ay + by) / 2, (az + bz) / 2]),
  );
}

/**
 * Halterung für die hochkante Karte: Blech, Steckplatz und Flachbandkabel zum Mainboard, in Weltmassen.
 * `card` ist der Ursprung der Karte, `slot` der Steckplatz auf der Platine.
 */
export function riserModel([x, y, z]: Vec3, [, slotY, surface]: Vec3): Group {
  const cable = surface + 9;
  const plate = material("darkMetal");
  const slot = material("slot");
  const ribbon = material("rubber");
  return group(
    // Das Blech bleibt über den Lüftern am Boden.
    span([x - 2, y - 1, z - 2], [x + 180, y, z + 24], plate),
    span([x + 40, y, z + 0.5], [x + 139, y + 7.5, z + 8], slot),
    span([x + 48, y + 1, cable], [x + 131, y + 2.5, z + 0.5], ribbon),
    span([x + 48, y + 1, cable], [x + 131, slotY - 4, cable + 1.5], ribbon),
    span([x + 45, slotY - 8, surface], [x + 134, slotY - 1, cable + 1.5], slot),
  );
}

export function gpuModel(part: PartOf<"gpu">): Group {
  const length = part.dimensions.lengthMm ?? NOMINAL.length;
  // Ein Steckplatz ist 20,32 mm breit.
  const thickness = part.dimensions.widthMm ?? (part.specs.slots ? part.specs.slots * 20 : NOMINAL.thickness);
  const height = part.dimensions.heightMm ?? NOMINAL.height;
  const body = material("body", part.color);
  const middle = (height + BODY_BOTTOM) / 2;
  const boardEnd = length * 0.68;

  // Lüfter so gross, wie Höhe und Länge es zulassen.
  const fanCount = length < THREE_FANS_FROM_MM ? 2 : 3;
  const fanPitch = (length - 12) / fanCount;
  const opening = Math.min(height - BODY_BOTTOM - 9, fanPitch - 4) / 2;
  const fans = spread(fanCount, fanPitch);
  const center = 2 + (length - 2) / 2;
  const face = -thickness + 0.6;

  const sockets = [
    ...Array.from({ length: part.specs.pcie12v2x6 ?? 0 }, () => ({ columns: 6, pitch: 3 })),
    ...Array.from({ length: part.specs.pcie8Pin ?? 0 }, () => ({ columns: 4, pitch: 4.2 })),
  ];
  const notchTo = boardEnd - 4;
  const notchFrom = notchTo - Math.max(1, sockets.length) * 23;
  const placed = sockets.map((socket, i) => ({ ...socket, x: notchFrom + 11.5 + i * 23 }));

  const finFront = face + SHROUD_MM + 1;
  const [finBottom, finTop] = [BODY_BOTTOM + 3, height - 3];
  const pipes = spread(4, (height - BODY_BOTTOM) / 5, middle).map((z) =>
    cylinder(3, length - 12, [length / 2 + 4, -thickness * 0.45, z], material("copper"), "x", 10),
  );
  const shroudEdge = face + SHROUD_MM;
  const skirtTop = height - 0.6;

  const model = group(
    ...bracket(thickness, height),
    ...backplate(length, height, boardEnd + 8, body),
    ...board(boardEnd, height),
    ...powerSockets(placed, height - 5),
    fins([5, finFront, finBottom], [notchFrom, PCB_FRONT - 3, finTop]),
    // Unter den Stromsteckern sind die Rippen ausgespart.
    fins([notchFrom, finFront, finBottom], [notchTo, PCB_FRONT - 3, height - 26]),
    fins([notchTo, finFront, finBottom], [length - 2, -2.5, finTop]),
    ...pipes,
    mesh(
      panelGeometry(length - 2, skirtTop - BODY_BOTTOM, SHROUD_MM, 7, fans.map((x) => ({ x, radius: opening }))),
      body,
      [center, face + SHROUD_MM / 2, (skirtTop + BODY_BOTTOM) / 2],
    ),
    span([2, shroudEdge, skirtTop - 2.5], [length - 7, face + SKIRT_MM, skirtTop], body),
    span([2, shroudEdge, BODY_BOTTOM], [length - 7, face + SKIRT_MM, BODY_BOTTOM + 2.5], body),
    repeated(
      cylinderGeometry(2.2, 1, 10),
      material("darkMetal"),
      spread(fanCount - 1, fanPitch, center).flatMap((x) => [BODY_BOTTOM + 8, height - 8].map((z): Vec3 => [x, -thickness + 0.5, z])),
    ),
    fanRotors(fans.map((x) => [center + x, face + 6.2, (skirtTop + BODY_BOTTOM) / 2]), opening - 1.5, 9, 11),
  );
  if (part.lighting) {
    const strip = span([12, face + 15, height - 1.5], [length - 17, face + 19, height], material("light"));
    strip.name = "light";
    model.add(strip);
  }
  return model;
}
