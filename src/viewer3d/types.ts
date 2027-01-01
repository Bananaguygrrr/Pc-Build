/**
 * Gemeinsame Regeln aller 3D-Modelle. Einheit ist der Millimeter.
 *
 * Weltkoordinaten (Sicht durchs Seitenfenster):
 *   x: vorne (+) / hinten (-), y: oben (+), Boden bei y = 0, z: Seitenfenster (+) / Mainboard-Träger (-).
 *   Das Gehäuse liegt mittig: x in [-Tiefe/2, Tiefe/2], y in [0, Höhe], z in [-Breite/2, Breite/2].
 *
 * Jede Modellfunktion liefert eine Gruppe in eigenen (lokalen) Koordinaten. Der Körper füllt dort genau den
 * Quader aus den Datenblatt-Massen (Toleranz 2 mm). Was nicht zum Datenblatt-Mass gehört (Schläuche, Kabel,
 * Lüfter am Radiator), trägt `userData.extra = true`.
 *
 *   Gehäuse      Ursprung wie die Welt. x = Länge (Tiefe), y = Höhe, z = Breite.
 *   Mainboard    Ursprung an der hinteren oberen Ecke der Platinenrückseite. x in [0, Breite],
 *                y in [-Länge, 0], Bauteile nach +z. Platine 1,6 mm dick.
 *   Prozessor    Ursprung Sockelmitte auf der Platine, Körper nach +z (Höhe `CPU_TOP_MM`).
 *   RAM-Riegel   Ursprung Slotmitte auf der Platine. x = Dicke (mittig), y = Länge (mittig), z in [0, Höhe].
 *   M.2-SSD      Ursprung Steckerseite auf der Platine. x in [0, Länge], y = Breite (mittig), z = Höhe.
 *   Grafikkarte  Ursprung an der Slotblende. x in [0, Länge], y in [-Dicke, 0] (Lüfter nach -y),
 *                z in [0, Höhe] (z = 0 Steckerleiste). Hochkant wird um -90° um x gedreht.
 *   Netzteil     Ursprung Mitte der Unterkante der Rückseite. x in [0, Länge], y in [0, Höhe], z mittig.
 *   Luftkühler   Ursprung Mitte auf dem Prozessor. x = Länge (mittig), y = Breite (mittig), z in [0, Höhe].
 *   AIO-Pumpe    Ursprung Mitte auf dem Prozessor, Körper nach +z.
 *   AIO-Radiator Ursprung Mitte der Aussenfläche. x = Länge, z = Breite (beide mittig), y in [-Dicke, 0],
 *                Lüfter darunter (extra). So sitzt er oben im Gehäuse.
 *   Lüfter       Ursprung in der Mitte, Achse y (Luft strömt nach +y). x, z = Grösse, y = Dicke, alle mittig.
 */

export type Vec3 = [x: number, y: number, z: number];

/** Dicke der Mainboard-Platine. */
export const PCB_MM = 1.6;
/** Höhe der Oberseite des Prozessors über der Platine. Darauf sitzt der Kühler. */
export const CPU_TOP_MM = 7.5;

export interface Mount {
  position: Vec3;
  /** Eulerwinkel in Radiant, Reihenfolge XYZ. */
  rotation: Vec3;
}

export interface BoardAnchors {
  /** Sockelmitte auf der Platine (lokale Koordinaten des Mainboards). */
  cpu: Vec3;
  /** Slotmitten in der Reihenfolge, in der sie bestückt werden (A2, B2, A1, B1). */
  ram: Vec3[];
  /** Ursprung der liegenden Grafikkarte: Slotblende am ersten x16-Steckplatz. */
  gpu: Vec3;
  /** Steckerseite der M.2-Steckplätze, erst der beim Prozessor. */
  m2: Vec3[];
}

/**
 * Nominale Positionen auf einem ATX-Mainboard. Alle Boards im Katalog sind ATX; die Hersteller geben die
 * Positionen nicht in Zahlen an.
 */
export const ATX: BoardAnchors = {
  cpu: [105, -85, PCB_MM],
  ram: [
    [180, -90, PCB_MM],
    [200, -90, PCB_MM],
    [170, -90, PCB_MM],
    [190, -90, PCB_MM],
  ],
  gpu: [0, -182, PCB_MM],
  m2: [
    [75, -140, PCB_MM],
    [75, -215, PCB_MM],
    [75, -262, PCB_MM],
    [75, -285, PCB_MM],
  ],
};

/** Mini-ITX misst 170 × 170 mm: zwei Riegel näher am Prozessor, Steckplatz ganz unten. */
const ITX: BoardAnchors = {
  cpu: ATX.cpu,
  ram: [
    [141.5, -90, PCB_MM],
    [152, -90, PCB_MM],
  ],
  gpu: [0, -160, PCB_MM],
  m2: [[40, -144, PCB_MM]],
};

/** Normmasse, wenn die Quelle keine nennt. Breite nach vorne, Länge nach unten. */
export const BOARDS = {
  "E-ATX": { width: 277, length: 305, anchors: ATX },
  ATX: { width: 244, length: 305, anchors: ATX },
  mATX: { width: 244, length: 244, anchors: { ...ATX, m2: ATX.m2.slice(0, 2) } },
  ITX: { width: 170, length: 170, anchors: ITX },
};

export interface CaseLayout {
  /** Ursprung des Mainboards in Weltkoordinaten. */
  board: Vec3;
  psu: Mount;
  /** Mitte jedes Lüfterplatzes je Einbauplatz und Grösse, so viele wie das Gehäuse nimmt. */
  fans: Partial<Record<import("@/domain/specs").MountPosition, Partial<Record<120 | 140, Mount[]>>>>;
  /** Aussenfläche eines Radiators je Einbauplatz, Drehung wie beim Radiator-Ursprung beschrieben. */
  radiators: Partial<Record<import("@/domain/specs").MountPosition, Mount>>;
  /** Wohin ein Radiator kommt, wenn das Gehäuse keinen Platz dafür nennt. */
  spare: Mount;
  /** Ursprung der hochkant gestellten Grafikkarte. `null`, wenn das Gehäuse das ausschliesst. */
  verticalGpu: Vec3 | null;
  /** Oberkante von Boden oder Netzteilabdeckung. Tiefer kann die hochkante Karte nicht. */
  floor: number;
  /** Bis hierhin reicht die Karte laut Datenblatt, wenn ein Radiator vorne sitzt. */
  cardEnd: number | null;
}
