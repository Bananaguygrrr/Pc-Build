/** Netzteil: Stahlgehäuse aus zwei Schalen, Lüfter unten, Netzanschluss hinten, modulare Stecker vorne. */
import { CircleGeometry, TorusGeometry, type Group, type Object3D } from "three";
import type { PartOf } from "@/domain/types";
import { material } from "../materials";
import { box, boxGeometry, cylinderGeometry, group, mesh, panelGeometry, repeated, rounded, span, spread } from "../shapes";
import type { Vec3 } from "../types";
import { fanRotors } from "./gpu";

/** Nennmasse je Bauform. Die Länge ist frei, hier steht das Grundmass. */
const NOMINAL = {
  ATX: { length: 140, width: 150, height: 86 },
  SFX: { length: 100, width: 125, height: 63.5 },
  "SFX-L": { length: 130, width: 125, height: 63.5 },
};
/** Höhe der unteren Schale mit dem Lüfter. */
const TRAY_MM = 28;
/** Ebene der Rückwand. Anschluss und Schalter stehen bis x = 0 vor. */
const REAR = 0.8;

const vent = new CircleGeometry(3, 6);
const RING_COUNT = 6;
const ring = Array.from({ length: RING_COUNT }, (_, i) => new TorusGeometry((i + 1) / RING_COUNT, 0.012, 4, 40).rotateX(Math.PI / 2));

/** Drahtgitter vor der Lüfteröffnung. */
function grille(radius: number, x: number): Object3D[] {
  const wire = material("darkMetal");
  return [
    ...ring.map((geometry) => {
      const result = mesh(geometry, wire, [x, 0.9, 0]);
      result.scale.setScalar(radius);
      return result;
    }),
    ...[Math.PI / 4, -Math.PI / 4].map((angle) => {
      const strut = box([2 * radius, 1.2, 2], [x, 1.4, 0], wire);
      strut.rotation.y = angle;
      return strut;
    }),
  ];
}

/** Rückseite: Kaltgerätebuchse, Wippschalter, Wabenlöcher und Befestigungsschrauben. */
function rear(width: number, height: number): Object3D[] {
  const socket = { y: height - 30, z: width / 2 - 36 };
  // Bei flachen SFX-Netzteilen sitzt der Schalter neben der Buchse statt darunter.
  const low = height < 80;
  const toggle = low ? { y: socket.y, z: socket.z - 32 } : { y: height - 62, z: socket.z };
  const free = (y: number, z: number) =>
    (Math.abs(z - socket.z) > 22 || y < toggle.y - 13) && !(low && Math.abs(z - toggle.z) < 12);
  const holes = spread(Math.floor((height - 22) / 6.2), 6.2, height / 2).flatMap((y, row) =>
    spread(Math.floor((width - 26) / 7.2), 7.2, row % 2 ? 1.8 : -1.8)
      .filter((z) => free(y, z))
      .map((z): Vec3 => [z, y, 0]),
  );
  const honeycomb = repeated(vent, material("rubber"), holes);
  honeycomb.position.x = REAR - 0.1;
  honeycomb.rotation.y = -Math.PI / 2;

  const rocker = rounded([2, 12, 17], [1.3, toggle.y, toggle.z], 0.5, material("slot"));
  rocker.rotation.z = 0.08;
  const screws = [7, height - 7].flatMap((y) => [-1, 1].map((side): Vec3 => [y, -0.6, side * (width / 2 - 7)]));
  const heads = repeated(cylinderGeometry(3, 1, 10), material("steel"), screws);
  heads.rotation.z = Math.PI / 2;
  return [
    honeycomb,
    heads,
    box([1.6, 27, 33], [1, socket.y, socket.z], material("slot")),
    box([1.6, 19, 25], [0.9, socket.y, socket.z], material("rubber")),
    repeated(boxGeometry(1.6, 6, 2), material("steel"), [
      [0.8, socket.y + 3.5, socket.z],
      [0.8, socket.y - 3.5, socket.z - 6],
      [0.8, socket.y - 3.5, socket.z + 6],
    ]),
    box([1, 16, 21], [0.7, toggle.y, toggle.z], material("rubber")),
    rocker,
  ];
}

interface Socket {
  columns: number;
  pitch: number;
}

/** Eine Reihe Buchsen mit je zwei Pinreihen, mittig auf der Höhe `y`. */
function socketRow(sockets: Socket[], x: number, y: number): Object3D[] {
  const gap = 3.5;
  const widthOf = ({ columns, pitch }: Socket) => columns * pitch + 2;
  let edge = -(sockets.reduce((sum, socket) => sum + widthOf(socket) + gap, -gap) / 2);
  return sockets.flatMap((socket) => {
    const { columns, pitch } = socket;
    const z = edge + widthOf(socket) / 2;
    edge += widthOf(socket) + gap;
    const pins = spread(columns, pitch, z).flatMap((pz) => spread(2, pitch, y).map((py): Vec3 => [x - 0.4, py, pz]));
    return [
      box([2, 2 * pitch + 2, widthOf(socket)], [x - 1.3, y, z], material("slot")),
      repeated(boxGeometry(0.8, pitch * 0.72, pitch * 0.72), material("rubber"), pins),
    ];
  });
}

export function psuModel(part: PartOf<"psu">): Group {
  const nominal = NOMINAL[part.specs.formFactor ?? "ATX"];
  const length = part.dimensions.lengthMm ?? nominal.length;
  const width = part.dimensions.widthMm ?? nominal.width;
  const height = part.dimensions.heightMm ?? nominal.height;
  const body = material("body", part.color);
  const middle = length / 2;
  const opening = Math.min(length, width) / 2 - 8;
  const shell = length - 2 * REAR;

  const eightPin: Socket = { columns: 4, pitch: 4.2 };
  const rows: Socket[][] = [
    // Mainboard (10 + 18 Pins) und 12V-2x6
    [{ columns: 5, pitch: 4.2 }, { columns: 9, pitch: 4.2 }, ...Array.from({ length: part.specs.pcie12v2x6 ?? 0 }, () => ({ columns: 6, pitch: 3 }))],
    // PCIe nach Datenblatt, dazu zwei für den Prozessor. Auf schmalen Netzteilen nur so viele, wie nebeneinander passen.
    Array.from({ length: Math.min((part.specs.pcie8Pin ?? 0) + 2, Math.floor((width - 2.5) / 22.3)) }, () => eightPin),
    // Laufwerke
    Array.from({ length: 4 }, () => ({ columns: 3, pitch: 4.2 })),
  ];

  return group(
    mesh(panelGeometry(shell, width, TRAY_MM, 2, [{ x: 0, radius: opening }]), body, [middle, TRAY_MM / 2, 0]),
    mesh(panelGeometry(shell, width, height - TRAY_MM, 2), body, [middle, (height + TRAY_MM) / 2, 0]),
    // Glatte Stirnseiten über der Fuge der beiden Schalen
    span([REAR, 3, 3 - width / 2], [3, height - 3, width / 2 - 3], body),
    span([length - 3, 3, 3 - width / 2], [length - REAR, height - 3, width / 2 - 3], body),
    fanRotors([[middle, 14, 0]], opening - 2, 18, 9),
    ...grille(opening, middle),
    ...rear(width, height),
    ...rows.flatMap((sockets, i) => socketRow(sockets, length, height * (0.76 - 0.26 * i))),
  );
}
