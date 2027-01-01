/** Mainboard und Prozessor. Positionen ohne Datenblattangabe sind nominal und passen zu den Ankern in `BOARDS`. */
import { ExtrudeGeometry, Shape, type Group, type InstancedMesh, type Material, type Object3D } from "three";
import type { PartOf } from "@/domain/types";
import { material } from "../materials";
import { box, boxGeometry, cylinder, cylinderGeometry, group, mesh, repeated, rounded, span } from "../shapes";
import { ATX, BOARDS, CPU_TOP_MM, PCB_MM, type Vec3 } from "../types";

const DIMM_SLOT: Vec3 = [6.8, 143, 8];
const PCIE_X = 44;
/** Etwas niedriger als echt, damit das Gehäuse der Grafikkarte darüber Platz hat. */
const PCIE_HEIGHT_MM = 8.8;
const PCIE_PITCH_MM = 20.32;
const SATA_PITCH_MM = 16;

const rowX = (count: number, x: number, pitch: number, y: number, z: number): Vec3[] =>
  Array.from({ length: count }, (_, i) => [x + i * pitch, y, z]);
const rowY = (count: number, x: number, y: number, pitch: number, z: number): Vec3[] =>
  Array.from({ length: count }, (_, i) => [x, y - i * pitch, z]);

/** Gleiche Zylinder, die mit der Unterkante auf der Platine stehen. */
function standing(radius: number, height: number, points: [x: number, y: number][], finish: Material): InstancedMesh {
  const result = repeated(
    cylinderGeometry(radius, height, 12),
    finish,
    points.map(([x, y]) => [x, PCB_MM + height / 2, -y]),
  );
  result.rotation.x = Math.PI / 2;
  return result;
}

const polygon = (points: [number, number][]) => {
  const shape = new Shape();
  points.forEach(([x, y], i) => (i === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)));
  return shape.closePath() as Shape;
};

/** Flach genug, dass die Lamellen eines breiten Doppelturms darüber passen. */
const IO_COVER = { top: -16, length: 142, height: 31 };

/** Abdeckung der Anschlüsse: hinten hoch, zum Sockel hin abgeschrägt. */
const ioCoverGeometry = new ExtrudeGeometry(
  polygon([
    [0, 0],
    [34, 0],
    [34, 18],
    [23, IO_COVER.height],
    [0, IO_COVER.height],
  ]),
  { depth: IO_COVER.length, bevelEnabled: false },
).rotateX(Math.PI / 2);

function rearIo(finish: Material): Object3D[] {
  const steel = material("steel");
  return [
    mesh(ioCoverGeometry, finish, [0, IO_COVER.top, PCB_MM]),
    // Fugen in der Abdeckung.
    repeated(boxGeometry(23, 1, 0.4), material("rubber"), rowY(3, 11.5, -118, 6, PCB_MM + IO_COVER.height)),
    repeated(boxGeometry(1, 13, 5.5), steel, [
      ...rowY(4, -0.2, -62, 17, PCB_MM + 6),
      ...rowY(4, -0.2, -62, 17, PCB_MM + 15),
    ]),
    // Bildausgang, Netzwerk und Audio.
    box([1, 15, 6], [-0.2, -36, PCB_MM + 6], steel),
    box([1, 16, 14], [-0.2, -132, PCB_MM + 10], steel),
    repeated(boxGeometry(1, 6, 6), material("gold"), [
      [-0.2, -150, PCB_MM + 6],
      [-0.2, -150, PCB_MM + 17],
    ]),
  ];
}

function vrm(finish: Material): Object3D[] {
  const chokes: Vec3[] = [...rowY(7, 67, -46, 10.5, PCB_MM + 3), ...rowX(7, 78, 10.5, -36, PCB_MM + 3)];
  return [
    // Schmal genug, dass Pumpen bis 93,5 mm daneben passen.
    span([37, -22, PCB_MM], [57, -132, 14], finish),
    repeated(boxGeometry(20, 3.5, 14), finish, rowY(18, 47, -24.5, 6.2, 20)),
    span([70, -8, PCB_MM], [150, -30, 14], finish),
    repeated(boxGeometry(3.5, 22, 14), finish, rowX(13, 72.8, 6.2, -19, 20)),
    repeated(boxGeometry(8, 8, 6), material("darkMetal"), chokes),
  ];
}

/** Rahmen aus vier Leisten um eine Öffnung mit der Grösse `inner`. */
function frame([innerX, innerY]: [number, number], bar: number, bottom: number, top: number, finish: Material): Object3D[] {
  const [x, y] = [innerX / 2, innerY / 2];
  return [-1, 1].flatMap((side) => [
    span([side * x, -y - bar, bottom], [side * (x + bar), y + bar, top], finish),
    span([-x, side * y, bottom], [x, side * (y + bar), top], finish),
  ]);
}

const isLga1851 = (socket: string | null) => socket === "LGA1851";
/** Trägerplatine des Prozessors. Der LGA1851 steht auf dem Mainboard hochkant. */
const substrateSize = (socket: string | null): [x: number, y: number] => (isLga1851(socket) ? [37.5, 45] : [40, 40]);

function cpuSocket(socket: string | null): Group {
  const [x, y] = substrateSize(socket);
  const steel = material("steel");
  const plastic = material("slot");
  const lever = x / 2 + 10;
  const result = group(
    ...frame([x + 1, y + 1], 7, 0, 3, plastic),
    ...frame([x + 1, y + 1], 5.5, 3, 4.6, steel),
    // Kontaktfeld, vom Prozessor verdeckt.
    box([x - 4, y - 4, 1.4], [0, 0, 0.7], material("gold")),
    cylinder(0.9, y + 8, [lever, 0, 3.5], steel, "y", 8),
    box([3, 6, 2], [lever, -y / 2 - 5, 3.5], steel),
  );
  if (isLga1851(socket)) {
    // Bohrungen für den Kühler.
    for (const dx of [-39, 39]) for (const dy of [-39, 39]) result.add(cylinder(3, 0.4, [dx, dy, 0.2], material("darkMetal"), "z", 12));
  } else {
    // Kühlerhalterungen des AM5-Sockels.
    for (const dy of [-40, 40]) {
      result.add(box([66, 6, 5], [0, dy, 2.5], plastic));
      for (const dx of [-27, 27]) result.add(cylinder(2.4, 1, [dx, dy, 5.5], material("darkMetal"), "z", 12));
    }
  }
  result.position.set(...ATX.cpu);
  return result;
}

function ramSlots(anchors: Vec3[]): Object3D[] {
  const [width, length, height] = DIMM_SLOT;
  const at = (dy: number, z: number) => anchors.map(([x, y]): Vec3 => [x, y + dy, PCB_MM + z]);
  return [
    repeated(boxGeometry(width, length, height), material("slot"), at(0, height / 2)),
    repeated(boxGeometry(1.8, length - 8, 0.2), material("rubber"), at(0, height)),
    // Verriegelung an beiden Enden, ausserhalb des Riegels.
    repeated(boxGeometry(5, 4, 14), material("plastic"), [...at(69.3, 7), ...at(-69.3, 7)]),
  ];
}

function pcieSlot(length: number, y: number, finish: Material): Object3D[] {
  return [
    span([PCIE_X, y - 3.7, PCB_MM], [PCIE_X + length, y + 3.7, PCB_MM + PCIE_HEIGHT_MM], finish),
    box([length - 4, 1.8, 0.2], [PCIE_X + length / 2, y, PCB_MM + PCIE_HEIGHT_MM], material("rubber")),
  ];
}

function m2Slot([x, y, z]: Vec3): Object3D[] {
  const plastic = material("slot");
  const steel = material("steel");
  return [
    // Buchse: hinten geschlossen, vorne greift die Oberkante über die SSD.
    span([x - 5, y - 11, z], [x - 0.2, y + 11, z + 4.2], plastic),
    span([x - 0.2, y - 11, z + 2.6], [x + 3.5, y + 11, z + 4.2], plastic),
    // Bohrung für 60 mm, dann Schraube für 80 mm.
    cylinder(2.7, 0.3, [x + 60, y, z + 0.15], steel, "z", 12),
    cylinder(1.6, 1, [x + 80, y, z + 0.5], steel, "z", 12),
    cylinder(2.7, 1, [x + 80, y, z + 1.4], steel, "z", 12),
  ];
}

/** Stromanschluss mit zwei Pin-Reihen entlang `axis`. */
function powerConnector([x, y]: [number, number], pinsPerRow: number, axis: "x" | "y"): Object3D[] {
  const length = pinsPerRow * 4.2 + 1.2;
  const top = PCB_MM + 12;
  const wells = Array.from({ length: pinsPerRow * 2 }, (_, i): Vec3 => {
    const along = (Math.floor(i / 2) - (pinsPerRow - 1) / 2) * 4.2;
    const across = i % 2 ? 2.1 : -2.1;
    return axis === "x" ? [x + along, y + across, top] : [x + across, y + along, top];
  });
  const size: Vec3 = axis === "x" ? [length, 9.6, 12] : [9.6, length, 12];
  return [box(size, [x, y, PCB_MM + 6], material("slot")), repeated(boxGeometry(3.2, 3.2, 0.3), material("rubber"), wells)];
}

/** Anschlüsse am rechten Rand ab `top`, so viele wie bis zur Unterkante passen. */
function sata(ports: number, edge: number, top: number, length: number): Object3D[] {
  const count = Math.min(ports, Math.floor((length - 8 + top) / SATA_PITCH_MM) + 1);
  return [
    repeated(boxGeometry(14, 14, 7.5), material("slot"), rowY(count, edge - 7, top, SATA_PITCH_MM, PCB_MM + 3.8)),
    repeated(boxGeometry(0.4, 11, 3), material("rubber"), rowY(count, edge, top, SATA_PITCH_MM, PCB_MM + 3.8)),
  ];
}

/** Bleibt niedrig, weil die Grafikkarte darüber liegt. */
function chipset(finish: Material, y: number): Object3D[] {
  return [
    rounded([62, 66, 7], [192, y, PCB_MM + 3.5], 1.5, finish),
    repeated(boxGeometry(1.2, 58, 0.3), material("rubber"), rowX(4, 204, 4.5, y, PCB_MM + 7)),
    rounded([26, 58, 1.2], [180, y, PCB_MM + 7.2], 0.5, material("darkMetal")),
  ];
}

/** Bohrungen nach ATX-Norm. */
const MOUNTING_HOLES = [6.35, 163.8, 233.7].flatMap((x) => [-10.2, -165.1, -294.6].map((y): [number, number] => [x, y]));

/** Kleinteile an ihren ATX-Plätzen. Was über eine kleinere Platine hinausstünde, fällt weg. */
function smallParts(width: number, length: number): Object3D[] {
  const inside = ([x, y]: number[]) => x! < width - 5 && y! > -(length - 5);
  const capacitors = [
    ...rowY(6, 153, -62, 9, 0),
    ...rowY(4, 16, -236, 9, 0),
    ...rowY(4, 26, -236, 9, 0),
    ...rowX(3, 212, 9, -176, 0),
  ]
    .filter(inside)
    .map(([x, y]): [number, number] => [x, y]);
  const chips: Vec3[] = [
    [22, -216, PCB_MM + 0.6],
    [30, -196, PCB_MM + 0.6],
    [216, -150, PCB_MM + 0.6],
  ];
  const parts: Object3D[] = [
    standing(3, 7, capacitors, material("darkMetal")),
    standing(3.4, 0.2, MOUNTING_HOLES.filter(inside), material("darkMetal")),
    // Audio-Chip, Netzwerk-Chip und Controller.
    repeated(boxGeometry(8, 8, 1.2), material("chip"), chips.filter(inside)),
    // Lüfteranschlüsse am oberen Rand, Stiftleisten unten.
    repeated(boxGeometry(10, 4, 6), material("slot"), [
      ...rowX(2, 182, 15, -6, PCB_MM + 3),
      ...rowX(6, 30, 20, 6 - length, PCB_MM + 3),
    ].filter(inside)),
  ];
  // Knopfzelle und Anschluss am rechten Rand haben nur auf grösseren Platinen Platz.
  if (inside([125, -238])) parts.push(cylinder(10, 3.2, [125, -238, PCB_MM + 1.6], material("steel"), "z"));
  if (length > 200) parts.push(box([7, 16, 9], [width - 8, -146, PCB_MM + 4.5], material("slot")));
  return parts;
}

export function boardModel(part: PartOf<"motherboard">): Group {
  const { specs, color, dimensions } = part;
  const form = specs.formFactor ?? "ATX";
  const board = BOARDS[form];
  const width = dimensions.widthMm ?? board.width;
  const length = dimensions.lengthMm ?? board.length;
  const { ram, gpu, m2 } = board.anchors;
  const finish = material("body", color);
  const plastic = material("slot");
  // Der x16-Steckplatz liegt unter der Platine der Grafikkarte, etwas unterhalb ihrer Oberkante.
  const slot = gpu[1] - 4.3;
  const lower = [
    [39, slot - 3 * PCIE_PITCH_MM],
    [25, slot - 5 * PCIE_PITCH_MM],
  ].filter(([, y]) => y! > -(length - 6));
  return group(
    span([0, 0, 0], [width, -length, PCB_MM], material("pcb")),
    ...rearIo(finish),
    ...vrm(finish),
    cpuSocket(specs.socket),
    ...ramSlots(ram),
    ...pcieSlot(92, slot, material("steel")),
    ...lower.flatMap(([size, y]) => pcieSlot(size!, y!, plastic)),
    ...m2.slice(0, specs.m2Slots?.length ?? m2.length).flatMap(m2Slot),
    ...powerConnector([width - 7, -100], 12, "y"),
    ...powerConnector([49, -8], 4, "x"),
    // Auf ITX neben dem Speicher, sonst unten rechts.
    ...sata(specs.sataPorts ?? 4, width, form === "ITX" ? -134 : -208, length),
    // Auf ITX sitzt der Chipsatz unter der SSD.
    ...(form === "ITX" ? [] : chipset(finish, form === "mATX" ? -206 : -236)),
    ...smallParts(width, length),
  );
}

const SUBSTRATE_MM = 2.6;

/** Eine Seite des AM5-Heatspreaders mit zwei Aussparungen, danach um 90° gedreht für die nächste. */
const AM5_SIDE: [number, number][] = [
  [-18, -18],
  [-12, -18],
  [-12, -14],
  [-4, -14],
  [-4, -18],
  [4, -18],
  [4, -14],
  [12, -14],
  [12, -18],
];

const am5SpreaderGeometry = new ExtrudeGeometry(
  polygon([0, 1, 2, 3].flatMap((turn) => AM5_SIDE.map((point) => quarterTurns(point, turn)))),
  { depth: CPU_TOP_MM - SUBSTRATE_MM, bevelEnabled: false },
);

function quarterTurns([x, y]: [number, number], turns: number): [number, number] {
  return turns === 0 ? [x, y] : quarterTurns([-y, x], turns - 1);
}

/** Ursprung Sockelmitte auf der Platine. */
export function cpuModel(part: PartOf<"cpu">): Group {
  const { socket } = part.specs;
  const steel = material("steel");
  const [x, y] = substrateSize(socket);
  const substrate = box([x, y, SUBSTRATE_MM], [0, 0, SUBSTRATE_MM / 2], material("pcb"));
  if (isLga1851(socket)) {
    return group(
      substrate,
      // Breiter Flansch, auf den der Sockelrahmen drückt, darüber die Kühlfläche.
      span([-16.5, -19, SUBSTRATE_MM], [16.5, 19, 4.8], steel),
      span([-17.8, -9, SUBSTRATE_MM], [17.8, 9, 4.8], steel),
      rounded([29, 36, CPU_TOP_MM - 4], [0, 0, (CPU_TOP_MM + 4) / 2], 0.6, steel),
    );
  }
  // Kondensatoren in den Aussparungen.
  const capacitors = [0, 1, 2, 3].flatMap((turn) =>
    [-10, -8, -6, 6, 8, 10].map((offset): Vec3 => [...quarterTurns([offset, -16.2], turn), SUBSTRATE_MM + 0.4]),
  );
  return group(
    substrate,
    mesh(am5SpreaderGeometry, steel, [0, 0, SUBSTRATE_MM]),
    repeated(boxGeometry(1.2, 1.2, 0.8), material("copper"), capacitors),
  );
}
