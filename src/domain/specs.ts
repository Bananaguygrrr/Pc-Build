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
    radiatorSizesMm: z.array(z.number()).nullable(),
    /** Nur wenn der Hersteller es nennt: Radiatorgrössen, die eine zusätzliche Halterung brauchen. */
    radiatorsWithExtraBracketMm: z.array(z.number()).optional(),
    driveBays25: int,
  }),
  cooler: z.strictObject({
    kind: z.enum(["air", "aio"]),
    sockets: z.array(z.string()).nullable(),
    heightMm: int,
    radiatorMm: int,
    /** Maximale Höhe der RAM-Module unter dem Kühler. */
    ramClearanceMm: int,
    /** Ragt der Kühler über die Speichersteckplätze? `false` = keine Höhengrenze. */
    coversRam: bool,
  }),
};

export type CategorySpecs = { [C in keyof typeof specSchemas]: z.infer<(typeof specSchemas)[C]> };
