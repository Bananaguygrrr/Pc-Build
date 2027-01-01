import { z } from "zod";

// `null` heisst unbekannt und wird nie als kompatibel gewertet.
const int = z.number().int().nonnegative().nullable();
const num = z.number().nonnegative().nullable();
const text = z.string().min(1).nullable();
const bool = z.boolean().nullable();

const ramType = z.enum(["DDR4", "DDR5"]).nullable();
const moduleType = z.enum(["DIMM", "SO-DIMM"]).nullable();
const boardForm = z.enum(["E-ATX", "ATX", "mATX", "ITX"]);
const psuForm = z.enum(["ATX", "SFX", "SFX-L"]);
const m2Protocol = z.enum(["NVMe", "SATA"]);

/** Einbauplätze für Lüfter und Radiatoren im Gehäuse. */
export const MOUNT_POSITIONS = ["rear", "top", "front", "side", "bottom"] as const;
export type MountPosition = (typeof MOUNT_POSITIONS)[number];
const position = z.enum(MOUNT_POSITIONS);
const fanSize = z.enum(["120", "140"]);
const count = z.number().int().positive();

export const specSchemas = {
  cpu: z.strictObject({
    socket: text,
    cores: int,
    threads: int,
    tdpW: int,
    /** Maximale Paketleistung (PPT/PL2). */
    maxPowerW: int,
    integratedGraphics: bool,
    memoryTypes: z.array(z.enum(["DDR4", "DDR5"])).nullable(),
    coolerIncluded: bool,
  }),
  motherboard: z.strictObject({
    socket: text,
    chipset: text,
    formFactor: boardForm.nullable(),
    ramType,
    moduleType,
    ramSlots: int,
    maxRamGb: int,
    m2Slots: z.array(z.strictObject({ lengthsMm: z.array(z.number()), protocols: z.array(m2Protocol) })).nullable(),
    sataPorts: int,
    /** Bildausgänge für die Grafikeinheit im Prozessor. Leer = keine. */
    videoOutputs: z.array(z.enum(["HDMI", "DisplayPort", "USB-C", "VGA", "DVI"])).nullable(),
    /**
     * M.2-Steckplätze (Index in `m2Slots`), die belegt SATA-Anschlüsse abschalten,
     * immer (`any`) oder nur mit einer SATA-SSD (`sata`). Leer = keiner.
     */
    m2SataSharing: z
      .array(z.strictObject({ slot: z.number().int().nonnegative(), disables: z.number().int().positive(), mode: z.enum(["any", "sata"]) }))
      .nullable(),
    /** CPUs, für die der Hersteller die Unterstützung ab Werk bestätigt. */
    biosConfirmedCpus: z.array(z.string()),
  }),
  ram: z.strictObject({
    ramType,
    moduleType,
    modules: int,
    capacityGb: int,
    speedMts: int,
    casLatency: int,
    heightMm: num,
  }),
  gpu: z.strictObject({
    chip: text,
    vramGb: int,
    tdpW: int,
    recommendedPsuW: int,
    slots: num,
    pcie8Pin: int,
    pcie12v2x6: int,
  }),
  ssd: z.strictObject({
    capacityGb: int,
    formFactor: z.enum(["M.2", "2.5"]).nullable(),
    protocol: m2Protocol.nullable(),
    m2LengthMm: int,
  }),
  psu: z.strictObject({
    wattage: int,
    formFactor: psuForm.nullable(),
    efficiency: text,
    pcie8Pin: int,
    pcie12v2x6: int,
  }),
  case: z.strictObject({
    boardForms: z.array(boardForm).nullable(),
    /** Nur wenn der Hersteller es nennt: E-ATX-Mainboards passen nur bis zu dieser Breite. */
    eAtxMaxWidthMm: z.number().int().positive().optional(),
    psuForms: z.array(psuForm).nullable(),
    maxGpuLengthMm: int,
    /** GPU-Platz, wenn vorne ein Radiator montiert ist. */
    maxGpuLengthWithFrontRadiatorMm: int,
    maxGpuSlots: num,
    maxCoolerHeightMm: int,
    /** Nur wenn der Hersteller es nennt: Kühlerhöhe mit montierter seitlicher Lüfterhalterung. */
    coolerHeightWithSideBracketMm: z.number().int().positive().optional(),
    maxPsuLengthMm: int,
    /** Nur wenn der Hersteller es nennt: Netzteillänge mit zwei Festplattenschlitten. */
    psuLengthWithTwoTraysMm: z.number().int().positive().optional(),
    /** Radiatorgrössen je Einbauplatz. */
    radiatorMounts: z.partialRecord(position, z.array(z.number())).nullable(),
    /** Nur wenn der Hersteller es nennt: Radiatorgrössen, die eine zusätzliche Halterung brauchen. */
    radiatorsWithExtraBracketMm: z.array(z.number()).optional(),
    /** Nur wenn der Hersteller es nennt: Dicke von Radiator samt Lüftern, die oben höchstens Platz hat. */
    topRadiatorMaxMm: z.number().int().positive().optional(),
    /** Höchstzahl Lüfter je Einbauplatz und Grösse. Ein Platz nimmt entweder 120er oder 140er auf. */
    fanMounts: z.partialRecord(position, z.partialRecord(fanSize, count)).nullable(),
    /** Ab Werk eingebaute Lüfter. Leer = keine. */
    includedFans: z.array(z.strictObject({ position, sizeMm: count, count })).nullable(),
    /** Grafikkarte hochkant: ab Werk, mit Zubehör, Plätze da (Halterung nicht erfasst) oder gar nicht. */
    verticalGpu: z.enum(["built-in", "kit", "slots", "none"]).nullable(),
    /** Nur wenn der Hersteller es nennt: Steckplätze, die eine hochkant montierte Karte höchstens belegt. */
    maxVerticalGpuSlots: z.number().positive().optional(),
    driveBays25: int,
  }),
  cooler: z.strictObject({
    kind: z.enum(["air", "aio"]),
    sockets: z.array(z.string()).nullable(),
    heightMm: int,
    radiatorMm: int,
    /** Nur wenn der Hersteller es nennt: Radiator samt Lüftern, sonst zählen 25 mm Lüfter dazu. */
    radiatorWithFansMm: z.number().positive().optional(),
    /** Maximale Höhe der RAM-Module unter dem Kühler. */
    ramClearanceMm: int,
    /** Ragt der Kühler über die Speichersteckplätze? `false` = keine Höhengrenze. */
    coversRam: bool,
  }),
  fan: z.strictObject({
    sizeMm: int,
    maxRpm: int,
    airflowM3h: num,
  }),
};

export type CategorySpecs = { [C in keyof typeof specSchemas]: z.infer<(typeof specSchemas)[C]> };
