import type { Category } from "@/domain/types";
import { categoryNames } from "@/i18n/de";

const list = (items: string[]) =>
  items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} und ${items.at(-1)}`;

export const compatText = {
  labels: {
    gpuLength: "Länge der Grafikkarte",
    coolerHeight: "Höhe des CPU-Kühlers",
    psuLength: "Länge des Netzteils",
    ramHeight: "Höhe des Arbeitsspeichers",
  },

  socketOk: (socket: string) => `Prozessor und Mainboard haben beide den Sockel ${socket}.`,
  socketMismatch: (cpu: string, board: string) =>
    `Der Prozessor braucht den Sockel ${cpu}, das Mainboard hat ${board}.`,
  socketUnknown: "Der Sockel von Prozessor oder Mainboard ist nicht erfasst.",

  biosOk: "Der Hersteller des Mainboards bestätigt die Unterstützung dieses Prozessors ab Werk.",
  biosUnconfirmed:
    "Ob das Mainboard diesen Prozessor ohne BIOS-Update erkennt, ist nicht bestätigt. Frag beim Shop nach der BIOS-Version.",

  ramTypeOk: (type: string) => `Der Arbeitsspeicher ist ${type} und passt zu den anderen Teilen.`,
  ramTypeBoard: (ram: string, board: string) =>
    `Der Arbeitsspeicher ist ${ram}, das Mainboard braucht ${board}.`,
  ramTypeCpu: (ram: string, cpu: string[]) =>
    `Der Arbeitsspeicher ist ${ram}, der Prozessor unterstützt nur ${list(cpu)}.`,
  ramTypeUnknown: "Die Speichergeneration (DDR4 oder DDR5) ist nicht bei allen Teilen erfasst.",

  moduleOk: (type: string) => `Die Bauform ${type} passt zum Mainboard.`,
  moduleMismatch: (ram: string, board: string) =>
    `Die Speichermodule sind ${ram}, das Mainboard hat Steckplätze für ${board}.`,
  moduleUnknown: "Die Bauform der Speichermodule oder der Steckplätze ist nicht erfasst.",

  ramSlotsOk: (modules: number, slots: number) => `Speichermodule: ${modules} von ${slots} Steckplätzen belegt.`,
  ramSlotsTooMany: (modules: number, slots: number) =>
    `${modules} Speichermodule brauchen mehr Steckplätze, als das Mainboard hat (${slots}).`,
  ramSlotsUnknown: "Die Zahl der Speichermodule oder Steckplätze ist nicht erfasst.",

  ramSizeOk: (total: number, max: number) => `${total} GB Arbeitsspeicher, das Mainboard erlaubt ${max} GB.`,
  ramSizeTooBig: (total: number, max: number) =>
    `${total} GB Arbeitsspeicher sind zu viel, das Mainboard erlaubt höchstens ${max} GB.`,
  ramSizeUnknown: "Die Kapazität des Speichers oder das Maximum des Mainboards ist nicht erfasst.",

  graphicsIntegrated: "Ohne Grafikkarte läuft das Bild über die Grafikeinheit im Prozessor.",
  graphicsMissing:
    "Dieser Prozessor hat keine Grafikeinheit. Ohne Grafikkarte bleibt der Bildschirm schwarz.",
  graphicsUnknown: "Ob der Prozessor eine Grafikeinheit hat, ist nicht erfasst.",

  missingParts: (categories: Category[]) =>
    `Es fehlt noch: ${list(categories.map((category) => categoryNames[category]))}.`,
  coolerIncludedUnknown: "Ob dem Prozessor ein Kühler beiliegt, ist nicht erfasst.",

  boardFormOk: (form: string) => `Das ${form}-Mainboard passt ins Gehäuse.`,
  boardFormMismatch: (form: string, supported: string[]) =>
    `Das ${form}-Mainboard passt nicht in dieses Gehäuse. Möglich: ${list(supported)}.`,
  boardFormUnknown: "Der Formfaktor von Mainboard oder Gehäuse ist nicht erfasst.",

  gpuLengthOk: (spare: number) => `Die Grafikkarte passt ins Gehäuse, ${spare} mm bleiben frei.`,
  gpuLengthOkWithRadiator: (spare: number) =>
    `Die Grafikkarte passt auch mit Radiator an der Front, ${spare} mm bleiben frei.`,
  gpuTooLong: (over: number) => `Diese Grafikkarte ist ${over} mm zu lang für dieses Gehäuse.`,
  gpuRadiatorNotInFront: (over: number) =>
    `Mit dem Radiator an der Front wäre die Grafikkarte ${over} mm zu lang. Montiere ihn an einem anderen Platz.`,
  gpuLengthUnknown: "Die Länge der Grafikkarte oder der Platz im Gehäuse ist nicht erfasst.",

  gpuSlotsOk: (slots: number, max: number) => `Die Grafikkarte belegt ${slots} von ${max} möglichen Slots.`,
  gpuTooThick: (slots: number, max: number) =>
    `Die Grafikkarte ist ${slots} Slots dick, das Gehäuse sieht höchstens ${max} vor.`,
  gpuSlotsUnknown: "Die Dicke der Grafikkarte oder der Platz im Gehäuse ist nicht erfasst.",

  coolerSocketOk: (socket: string) => `Der Kühler lässt sich auf dem Sockel ${socket} montieren.`,
  coolerSocketMismatch: (socket: string) => `Der Kühler hat keine Halterung für den Sockel ${socket}.`,
  coolerSocketUnknown: "Die unterstützten Sockel des Kühlers oder der Sockel des Prozessors sind nicht erfasst.",

  coolerHeightOk: (spare: number) => `Der Kühler passt ins Gehäuse, ${spare} mm bleiben frei.`,
  coolerTooTall: (over: number) => `Dieser Kühler ist ${over} mm zu hoch für dieses Gehäuse.`,
  coolerHeightUnknown: "Die Höhe des Kühlers oder der Platz im Gehäuse ist nicht erfasst.",

  ramClearanceOk: (spare: number) => `Der Arbeitsspeicher passt unter den Kühler, ${spare} mm bleiben frei.`,
  ramTooTall: (over: number) =>
    `Der Arbeitsspeicher ist ${over} mm zu hoch für den Platz unter dem Kühler. Prüfe, ob sich der Lüfter höher setzen lässt, oder wähle flachere Module.`,
  ramClearanceUnknown: "Die Höhe der Speichermodule oder der Freiraum unter dem Kühler ist nicht erfasst.",

  radiatorOk: (size: number) => `Das Gehäuse nimmt den ${size}-mm-Radiator auf.`,
  radiatorMismatch: (size: number, supported: number[]) =>
    supported.length
      ? `Der ${size}-mm-Radiator passt nicht. Das Gehäuse unterstützt ${list(supported.map((mm) => `${mm} mm`))}.`
      : `Der ${size}-mm-Radiator passt nicht. Das Gehäuse hat keinen Radiatorplatz.`,
  radiatorUnknown: "Die Radiatorgrösse oder die Radiatorplätze im Gehäuse sind nicht erfasst.",

  powerOk: (wattage: number, load: number) =>
    `Das Netzteil liefert ${wattage} W bei geschätzt ${load} W Last.`,
  powerTooLow: (wattage: number, load: number) =>
    `Das Netzteil liefert nur ${wattage} W, die geschätzte Last ist ${load} W.`,
  powerBelowGpuAdvice: (wattage: number, advised: number) =>
    `Das Netzteil hat ${wattage} W. Für diese Grafikkarte empfiehlt der Hersteller ${advised} W.`,
  powerLittleReserve: (wattage: number, advised: number) =>
    `Wenig Reserve: Das Netzteil hat ${wattage} W, empfohlen sind ${advised} W.`,
  powerUnknown: "Die Leistungsdaten reichen nicht, um das Netzteil zu prüfen.",
  powerGpuAdviceUnknown: (wattage: number, load: number) =>
    `${wattage} W reichen für geschätzt ${load} W Last. Die Herstellerempfehlung zur Grafikkarte ist nicht erfasst.`,

  plugsOk: "Das Netzteil hat alle Stromstecker für die Grafikkarte.",
  plugsMissing: (type: string, needed: number, available: number) =>
    `Die Grafikkarte braucht ${needed} × ${type}, das Netzteil hat ${available}.`,
  plugsAdapter:
    "Das Netzteil hat keinen passenden 12V-2x6-Stecker. Prüfe, ob der Grafikkarte ein Adapter beiliegt und die 8-Pin-Stecker dafür reichen.",
  plugsUnknown: "Die Stromstecker von Grafikkarte oder Netzteil sind nicht erfasst.",

  psuFormOk: (form: string) => `Das Netzteil im Format ${form} passt ins Gehäuse.`,
  psuFormMismatch: (form: string, supported: string[]) =>
    `Das Gehäuse nimmt kein ${form}-Netzteil auf. Möglich: ${list(supported)}.`,
  psuFormUnknown: "Das Format des Netzteils oder des Gehäuses ist nicht erfasst.",

  psuLengthOk: (spare: number) => `Das Netzteil passt ins Gehäuse, ${spare} mm bleiben frei.`,
  psuTooLong: (over: number) => `Dieses Netzteil ist ${over} mm zu lang für dieses Gehäuse.`,
  psuLengthUnknown: "Die Länge des Netzteils oder der Platz im Gehäuse ist nicht erfasst.",

  m2Ok: (drives: number, slots: number) => `M.2-SSDs: ${drives} von ${slots} Steckplätzen belegt.`,
  m2TooMany: (drives: number, slots: number) =>
    `${drives} M.2-SSDs brauchen mehr Steckplätze, als das Mainboard hat (${slots}).`,
  m2NoSlot: (name: string) =>
    `Die ${name} passt in keinen M.2-Steckplatz dieses Mainboards (Länge oder Protokoll).`,
  m2Conflict: "Die M.2-SSDs lassen sich nicht gleichzeitig auf passende Steckplätze verteilen.",
  m2Unknown: "Bauform, Länge oder Protokoll der SSD oder die M.2-Steckplätze sind nicht erfasst.",

  sataOk: (drives: number, ports: number) => `SATA-SSDs: ${drives} von ${ports} Anschlüssen belegt.`,
  sataTooMany: (drives: number, ports: number) =>
    `${drives} SATA-SSDs brauchen mehr Anschlüsse, als das Mainboard hat (${ports}).`,
  sataUnknown: "Die Bauform der SSD oder die Zahl der SATA-Anschlüsse ist nicht erfasst.",

  baysOk: (drives: number, bays: number) => `2,5-Zoll-SSDs: ${drives} von ${bays} Einbauplätzen belegt.`,
  baysTooMany: (drives: number, bays: number) =>
    `${drives} SSDs im 2,5-Zoll-Format brauchen mehr Einbauplätze, als das Gehäuse hat (${bays}).`,
  baysUnknown: "Die Bauform der SSD oder die Zahl der 2,5-Zoll-Plätze ist nicht erfasst.",
};
