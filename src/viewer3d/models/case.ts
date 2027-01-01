/** Gehäuse und die Einbauplätze darin. Masse, die kein Datenblatt nennt, sind plausibel gewählt. */
import { Euler, ExtrudeGeometry, Matrix4, Path, Shape, Vector3, type Group, type Material, type Object3D } from "three";
import { MOUNT_POSITIONS, type MountPosition } from "@/domain/specs";
import type { PartOf } from "@/domain/types";
import { material } from "../materials";
import { box, boxGeometry, group, mesh, repeated, span } from "../shapes";
import { ATX, BOARDS, CPU_TOP_MM, PCB_MM, type CaseLayout, type Mount, type Vec3 } from "../types";

type Case = PartOf<"case">;

interface Style {
  front: "wood" | "mesh" | "bars" | "glass";
  /** Seitenwand mit Blick ins Innere. */
  window: "glass" | "screen";
  /** Netzteil in einer zweiten Kammer hinter dem Mainboard-Träger. */
  dual: boolean;
  /** Drehung des seitlichen Lüfterrahmens zur Grafikkarte hin, in Radiant. */
  sideAngle: number;
}

const STYLES: [slug: RegExp, style: Style][] = [
  [/^fractal-design-north-.*-mesh|^fractal-design-north-charcoal-black$/, { front: "wood", window: "screen", dual: false, sideAngle: 0 }],
  [/^be-quiet-pure-base/, { front: "bars", window: "glass", dual: false, sideAngle: 0 }],
  [/^lian-li-o11/, { front: "glass", window: "glass", dual: true, sideAngle: 0 }],
  [/^be-quiet-light-base/, { front: "glass", window: "glass", dual: true, sideAngle: Math.PI / 9 }],
];
const DEFAULT_STYLE: Style = { front: "mesh", window: "glass", dual: false, sideAngle: 0 };
/** So breit sind übernommene Gehäuse in aller Regel nur mit einer zweiten Kammer für das Netzteil. */
const DUAL_FROM_WIDTH_MM = 270;

const FRONT_DEPTH = { wood: 12, mesh: 8, bars: 8, glass: 4 };
const FOOT = 8.5;
const FLOOR = 10;
const BOARD = { x: 244, y: 305 };
const PSU = { width: 150, height: 86 };
const SHROUD_TOP = FLOOR + PSU.height + 2;
const FAN = 25;
/** Dickster Radiator samt Lüftern im Katalog. */
const RADIATOR = 66;
/** Dickste und höchste Grafikkarte. */
const GPU = { thickness: 62.5, height: 140 };
/** So weit steht die hochkante Karte vom Mainboard ab, darunter haben Chipsatzkühler und Kabel Platz. */
const RISER_GAP = 40;
const SLOT_PITCH = 20.32;

/** Aussenmasse und Innenflächen. */
function interior(part: Case) {
  const { lengthMm, widthMm, heightMm } = part.dimensions;
  const style = STYLES.find(([slug]) => slug.test(part.slug))?.[1] ?? {
    ...DEFAULT_STYLE,
    dual: (widthMm ?? 0) >= DUAL_FROM_WIDTH_MM,
  };
  const x = (lengthMm ?? 450) / 2;
  const z = (widthMm ?? 225) / 2;
  const height = heightMm ?? 465;
  const top = height - 4;
  const cooler = part.specs.maxCoolerHeightMm ?? 165;
  const rear = -x + 2;
  // In niedrigen Gehäusen rückt das Mainboard nach oben, sonst hinge es durch den Boden.
  const boardLength = Math.max(...(part.specs.boardForms ?? ["ATX"]).map((form) => BOARDS[form].length));
  const boardY = Math.min(top - 6, Math.max(top - (style.dual ? 64 : 55), FLOOR + boardLength + 4));
  const board: Vec3 = [rear + 4, boardY, z - cooler - CPU_TOP_MM - PCB_MM - 4];
  // Hinter der längsten Grafikkarte laut Datenblatt beginnen die Lüfter vorne, ohne Lüfterplätze die Front selbst.
  const wall = x - FRONT_DEPTH[style.front];
  const card = part.specs.maxGpuLengthMm;
  const front =
    card === null ? wall : Math.min(wall, board[0] + ATX.gpu[0] + card + (part.specs.fanMounts?.front ? FAN : 0));
  const room = part.specs.maxGpuLengthWithFrontRadiatorMm;
  const cardEnd = room ? board[0] + ATX.gpu[0] + room : null;
  return { style, x, z, height, top, rear, front, window: z - 4, board, cardEnd };
}

const UP: Vec3 = [0, 1, 0];
const FORWARD: Vec3 = [1, 0, 0];

/** Drehung, nach der die lokale Achse y nach `y` und die lokale Achse x nach `x` zeigt. */
function facing(y: Vec3, x: Vec3): Vec3 {
  const [axisX, axisY] = [new Vector3(...x), new Vector3(...y)];
  const matrix = new Matrix4().makeBasis(axisX, axisY, new Vector3().crossVectors(axisX, axisY));
  const { x: rx, y: ry, z: rz } = new Euler().setFromRotationMatrix(matrix);
  return [rx, ry, rz];
}

const flip = ([x, y, z]: Vec3): Vec3 => [-x, -y, -z];

interface Wall {
  /** Mitte des Platzes auf der Wand, für die Breite des Lüfters oder Radiators. */
  center: (width: number) => Vec3;
  /** Richtung durch die Wand hinaus. */
  out: Vec3;
  /** Lange Richtung. Der erste Lüfter sitzt am Anfang dieser Richtung. */
  along: Vec3;
  /** Ob die Lüfter hinausblasen. */
  exhaust: boolean;
}

function walls(part: Case): Record<MountPosition, Wall> {
  const { style, top, rear, front, window, board } = interior(part);
  const middle = (FLOOR + top) / 2;
  const surface = board[2] + PCB_MM;
  const down = flip(UP);

  const [sin, cos] = [Math.sin(style.sideAngle), Math.cos(style.sideAngle)];
  const side: Wall = style.dual
    ? {
        // Ganz hinter der Ebene des Mainboards, damit auch die längste Grafikkarte davor Platz hat.
        center: (width) => [front - 12 - (width / 2) * cos - RADIATOR * sin, middle, board[2] - (width / 2) * sin],
        out: [-sin, 0, cos],
        along: down,
        // Hinaus heisst hier aus der hinteren Kammer in die vordere.
        exhaust: true,
      }
    : {
        center: () => [front - FAN - 72, (SHROUD_TOP + top - FAN) / 2, window],
        out: [0, 0, 1],
        along: down,
        exhaust: false,
      };

  return {
    side,
    rear: {
      // Neben den Anschlüssen des Mainboards, auf der Höhe des Prozessors.
      center: (width) => [rear, board[1] + ATX.cpu[1] - 4, Math.min(window - 1, surface + 48 + width) - width / 2],
      out: [-1, 0, 0],
      along: down,
      exhaust: true,
    },
    // Zum Fenster hin versetzt, damit Radiator und Lüfter vor dem Mainboard vorbeigehen.
    top: { center: (width) => [0, top, window - 2 - width / 2], out: UP, along: FORWARD, exhaust: true },
    front: { center: () => [front, middle, 0], out: FORWARD, along: down, exhaust: false },
    bottom: {
      center: () => [0, style.dual ? FLOOR : SHROUD_TOP, (surface + window) / 2],
      out: down,
      along: FORWARD,
      exhaust: false,
    },
  };
}

function fanRow({ center, out, along, exhaust }: Wall, size: number, count: number): Mount[] {
  const middle = new Vector3(...center(size)).addScaledVector(new Vector3(...out), -FAN / 2);
  const rotation = facing(exhaust ? out : flip(out), along);
  return Array.from({ length: count }, (_, index) => {
    const { x, y, z } = middle.clone().addScaledVector(new Vector3(...along), (index - (count - 1) / 2) * size);
    return { position: [x, y, z], rotation };
  });
}

function psuMount(part: Case): Mount {
  const { style, z, rear } = interior(part);
  // In der hinteren Kammer liegt das Netzteil auf der Seite, der Lüfter schaut zur Seitenwand.
  return style.dual
    ? { position: [rear, FLOOR + 2 + PSU.width / 2, -z + 3], rotation: [Math.PI / 2, 0, 0] }
    : { position: [rear, FLOOR, 0], rotation: [0, 0, 0] };
}

export function caseLayout(part: Case): CaseLayout {
  const { style, window, board, cardEnd } = interior(part);
  const surface = board[2] + PCB_MM;
  const { fanMounts, radiatorMounts, verticalGpu } = part.specs;
  const wallOf = walls(part);
  const fans: CaseLayout["fans"] = {};
  const radiators: CaseLayout["radiators"] = {};

  for (const position of MOUNT_POSITIONS) {
    const wall = wallOf[position];
    const counts = fanMounts?.[position];
    if (counts) {
      const rows: Partial<Record<120 | 140, Mount[]>> = (fans[position] = {});
      for (const size of [120, 140] as const) {
        const count = counts[`${size}`];
        if (count) rows[size] = fanRow(wall, size, count);
      }
    }
    const sizes = radiatorMounts?.[position];
    if (sizes?.length) {
      const width = sizes.some((size) => size % 140 === 0) ? 140 : 120;
      radiators[position] = { position: wall.center(width), rotation: facing(wall.out, wall.along) };
    }
  }

  // Unter dem Prozessorkühler, auch unter breiten Doppeltürmen. Über Lüfter am Boden hebt sie erst `assemble`.
  // Nah am Mainboard, in schmalen Gehäusen noch näher, damit die Scheibe frei bleibt.
  const upright: Vec3 = [
    board[0] + ATX.gpu[0],
    board[1] + ATX.cpu[1] - 78 - GPU.height,
    Math.min(surface + RISER_GAP, window - 8 - GPU.thickness),
  ];
  return {
    board,
    psu: psuMount(part),
    fans,
    radiators,
    // Ist kein Platz erfasst, zeigt das Bild den Radiator oben und sagt das dazu.
    spare: { position: wallOf.top.center(140), rotation: facing(wallOf.top.out, wallOf.top.along) },
    // Ist nichts erfasst, zeigt das Bild die Karte trotzdem hochkant und sagt dazu, dass es offen ist.
    verticalGpu: verticalGpu === "none" ? null : upright,
    floor: style.dual ? FLOOR : SHROUD_TOP,
    cardEnd,
  };
}

/** Rechteck in einer Wand. Achsen: Wand quer zu x hat (z, y), quer zu y hat (x, z), quer zu z hat (x, y). */
type Rect = [u0: number, v0: number, u1: number, v1: number];

/** Blech quer zu `axis` zwischen `from` und `to`, mit rechteckigen Ausschnitten. */
function plate(axis: "x" | "y" | "z", from: number, to: number, rect: Rect, holes: Rect[], finish: Material) {
  const outline = <T extends Path>(path: T, [u0, v0, u1, v1]: Rect): T => {
    path.moveTo(u0, v0).lineTo(u1, v0).lineTo(u1, v1).lineTo(u0, v1).closePath();
    return path;
  };
  const shape = outline(new Shape(), rect);
  // In kleinen Gehäusen ragte sonst mancher Ausschnitt über das Blech hinaus.
  const inside = holes.map(([u0, v0, u1, v1]): Rect => [
    Math.max(u0, rect[0] + 0.5),
    Math.max(v0, rect[1] + 0.5),
    Math.min(u1, rect[2] - 0.5),
    Math.min(v1, rect[3] - 0.5),
  ]);
  shape.holes.push(...inside.filter(([u0, v0, u1, v1]) => u1 > u0 && v1 > v0).map((hole) => outline(new Path(), hole)));
  const result = mesh(new ExtrudeGeometry(shape, { depth: to - from, bevelEnabled: false }), finish);
  if (axis === "x") result.rotation.y = -Math.PI / 2;
  if (axis === "y") result.rotation.x = Math.PI / 2;
  result.position[axis] = axis === "z" ? from : to;
  return result;
}

/** Stäbe entlang der ersten Achse von `size`, gleichmässig von `from` bis `to` verteilt. */
function bars(axis: 0 | 1 | 2, from: number, to: number, pitch: number, size: Vec3, center: Vec3, finish: Material) {
  const count = Math.floor((to - from) / pitch);
  const start = (from + to - (count - 1) * pitch) / 2;
  const centers = Array.from({ length: count }, (_, index) => {
    const position: Vec3 = [...center];
    position[axis] = start + index * pitch;
    return position;
  });
  return repeated(boxGeometry(...size), finish, centers);
}

function frontPanel(part: Case, trayZ: number): Object3D[] {
  const { style, x, z, top, front } = interior(part);
  const body = material("body", part.color);
  const height = top - FOOT;
  const middle = (top + FOOT) / 2;

  if (style.front === "glass") {
    return [
      span([front, FOOT, -z], [x, top, trayZ], body),
      span([x - 4, FOOT, trayZ], [x, FOOT + 6, z], body),
      span([x - 4, top - 4, trayZ], [x, top, z], body),
      span([x - 3, FOOT + 6, trayZ], [x - 1, top - 4, z - 1], material("glass")),
    ];
  }

  const face = style.front === "wood" ? x - 8 : x;
  const edge = style.front === "bars" ? 24 : 8;
  const [halfWidth, halfHeight] = [z - edge, height / 2 - edge];
  const result: Object3D[] = [
    plate("x", front, face, [-z, FOOT, z, top], [[-halfWidth, middle - halfHeight, halfWidth, middle + halfHeight]], body),
    bars(1, middle - halfHeight, middle + halfHeight, 5, [1, 1.6, halfWidth * 2], [face - 2, 0, 0], body),
  ];
  if (style.front === "wood") {
    result.push(bars(2, -z + 4, z - 4, 14, [8, height - 16, 8], [x - 4, middle, 0], material("wood")));
  } else {
    const [pitch, width] = style.front === "bars" ? [14, 5] : [5, 1.6];
    result.push(bars(2, -halfWidth, halfWidth, pitch, [1, halfHeight * 2, width], [face - 1, middle, 0], body));
  }
  return result;
}

function rearPanel(part: Case): Object3D[] {
  const { style, x, z, top, rear, board } = interior(part);
  const [, boardY, boardZ] = board;
  const body = material("body", part.color);
  const darkMetal = material("darkMetal");
  const psu = psuMount(part).position;
  const psuHole: Rect = style.dual
    ? [psu[2] + 4, psu[1] - 71, psu[2] + PSU.height - 4, psu[1] + 71]
    : [-71, FLOOR + 4, 71, FLOOR + PSU.height - 4];
  // In kleinen Gehäusen enden die Steckplatzblenden am Boden und an der Seitenwand.
  const slots: Rect = [boardZ, Math.max(FLOOR, boardY - 304), Math.min(z - 2, boardZ + 112), boardY - 162];
  const holes: Rect[] = [psuHole, slots, [boardZ, boardY - 160, boardZ + 46, boardY - 4]];
  const across = slots[2] - slots[0];
  const result: Object3D[] = [
    bars(1, slots[1], slots[3], SLOT_PITCH, [1, 18, across], [rear - 1, 0, boardZ + across / 2], darkMetal),
  ];

  const fans = part.specs.fanMounts?.rear;
  if (fans) {
    const size = fans["140"] ? 140 : 120;
    const [, y, center] = walls(part).rear.center(size);
    const half = size / 2 - 6;
    holes.push([center - half, y - half, center + half, y + half]);
    result.push(bars(2, center - half, center + half, 9, [1, half * 2, 1.6], [rear - 1, y, 0], darkMetal));
  }
  return [plate("x", -x, rear, [-z, FOOT, z, top], holes, body), ...result];
}

/** Rahmen um die Lüfter neben dem Mainboard (Gehäuse mit zwei Kammern). */
function sideFrame(rows: Partial<Record<120 | 140, Mount[]>>, body: Material): Group {
  const size = rows[140] ? 140 : 120;
  const mounts = rows[size] ?? [];
  const half: [along: number, across: number] = [(size * mounts.length) / 2 + 1, size / 2 + 1];
  const frame = group(
    ...[-1, 1].flatMap((sign) => [
      box([half[0] * 2 + 10, 20, 5], [0, 0, sign * (half[1] + 2.5)], body),
      box([5, 20, half[1] * 2], [sign * (half[0] + 2.5), 0, 0], body),
    ]),
  );
  const [first, last] = [mounts[0], mounts[mounts.length - 1]];
  if (first && last) {
    frame.position.set(...first.position).lerp(new Vector3(...last.position), 0.5);
    frame.rotation.set(...first.rotation);
  }
  return frame;
}

export function caseModel(part: Case): Group {
  const { style, x, z, height, top, rear, front, window, board, cardEnd } = interior(part);
  const body = material("body", part.color);
  const boardFront = board[0] + BOARD.x;
  const boardBottom = board[1] - BOARD.y;
  // Abstandhalter zwischen Träger und Mainboard sind 6,5 mm hoch.
  const tray = board[2] - 6.5;
  const trayHoles: Rect[] = [
    [boardFront + 6, boardBottom + 20, boardFront + 18, boardBottom + 130],
    [boardFront + 6, boardBottom + 160, boardFront + 18, board[1] - 20],
  ];
  // Bei Glas vorne reicht das Seitenfenster bis zur Frontscheibe.
  const pane = style.front === "glass" ? x - 4 : front;
  const result = group(
    ...[-1, 1].flatMap((sx) =>
      [-1, 1].map((sz) => box([50, FOOT, 22], [sx * (x - 45), FOOT / 2, sz * (z - 20)], material("rubber"))),
    ),
    span([-x, FOOT, -z], [x, FLOOR, z], body),
    plate("y", top, height, [-x, -z, x, z], [[-x + 20, -z + 14, x - 20, z - 14]], body),
    bars(0, -x + 20, x - 20, 7, [3, 1.5, 2 * z - 28], [0, height - 2, 0], body),
    ...rearPanel(part),
    ...frontPanel(part, tray),
    // Schmaler Rahmen und Glas auf der Fensterseite.
    span([rear, FOOT, window], [pane, FOOT + 6, z], body),
    span([rear, top - 4, window], [pane, top, z], body),
    span([rear, FOOT + 6, window], [rear + 6, top - 4, z], body),
    span([rear + 6, FOOT + 6, z - 3], [pane, top - 4, z - 1], material(style.window)),
  );

  const rightPanel: Rect = [rear, FOOT, front, top];
  if (style.dual) {
    const vent: Rect = [x - 180, 50, x - 30, top - 40];
    const ventMiddle = (vent[1] + vent[3]) / 2;
    result.add(
      plate("z", -z, -z + 2, rightPanel, [vent], body),
      bars(0, vent[0], vent[2], 7, [4, vent[3] - vent[1], 1], [0, ventMiddle, -z + 1], body),
    );
    const fans = caseLayout(part).fans.side;
    if (fans) {
      const width = fans[140] ? 140 : 120;
      const [center, middle] = walls(part).side.center(width);
      const [halfX, halfY] = [width / 2 + 8, (width * (fans[width]?.length ?? 0)) / 2 + 8];
      trayHoles.push([center - halfX, middle - halfY, center + halfX, middle + halfY]);
      result.add(sideFrame(fans, body));
    }
  } else {
    // Ein Radiator vorne reicht vor der Netzteilabdeckung bis zum Boden.
    const end = Math.min(front - RADIATOR, cardEnd ?? front) - 7;
    const psuWindow: Rect = [rear + 14, FLOOR + 10, rear + 170, SHROUD_TOP - 12];
    result.add(
      span([rear, FOOT, -z], [front, top, -z + 2], body),
      span([rear, SHROUD_TOP - 1.5, tray], [end, SHROUD_TOP, window], body),
      plate("z", window - 2, window - 0.5, [rear, FLOOR, end, SHROUD_TOP - 1.5], [psuWindow], body),
    );
  }
  result.add(plate("z", tray - 1.5, tray, [rear, FLOOR, front, top], trayHoles, body));

  if (part.lighting && style.dual) {
    // Leuchtstreifen in L-Form oben und unten, entlang von Fenster und Front.
    const light = material("light");
    for (const y of [FOOT + 6, top - 6]) {
      const along = span([x - 6, y, tray], [x - 4, y + 2, window], light);
      result.add(span([rear + 6, y, window], [pane, y + 2, z], light), along);
    }
  }
  return result;
}
