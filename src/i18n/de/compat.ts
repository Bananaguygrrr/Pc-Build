import type { MountPosition } from "@/domain/specs";
import type { Category } from "@/domain/types";
import { categoryNames, mountNames } from "@/i18n/de";

const list = (items: string[]) =>
  items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} und ${items.at(-1)}`;
const either = (items: string[]) =>
  items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} oder ${items.at(-1)}`;
const sataPorts = (count: number) => `${count} SATA-${count === 1 ? "Anschluss" : "Anschlüsse"}`;

export const compatText = {
  labels: {
    gpuLength: "Länge der Grafikkarte",
    gpuLengthRadiator: (reduced: number, full: number) =>
      `Länge der Grafikkarte, mit Radiator vorne ${reduced} statt ${full} mm`,
    coolerHeight: "Höhe des CPU-Kühlers",
    coolerHeightSideBracket: (reduced: number, full: number) =>
      `Höhe des CPU-Kühlers, mit Lüfterhalterung ${reduced} statt ${full} mm`,
    psuLength: "Länge des Netzteils",
    psuLengthTwoTrays: (reduced: number, full: number) =>
      `Länge des Netzteils, mit zwei Festplattenschlitten ${reduced} statt ${full} mm`,
    ramHeight: "Höhe des Arbeitsspeichers",
    radiatorTop: "Radiator samt Lüftern oben",
  },

  socketOk: (socket: string) => `Prozessor und Mainboard haben beide den Sockel ${socket}.`,
  socketMismatch: (cpu: string, board: string) =>
    `Der Prozessor braucht den Sockel ${cpu}, das Mainboard hat ${board}.`,
  socketMismatchFix: (cpu: string, board: string) =>
    `Wähle ein Mainboard mit Sockel ${cpu} oder einen Prozessor für den Sockel ${board}.`,
  socketUnknown: "Der Sockel von Prozessor oder Mainboard ist nicht erfasst.",
  socketUnknownFix: "Vergleiche den Sockel in den Angaben der Hersteller.",

  biosOk: "Der Hersteller des Mainboards bestätigt die Unterstützung dieses Prozessors ab Werk.",
  biosUnconfirmed:
    "Ob das Mainboard diesen Prozessor ohne BIOS-Update erkennt, ist nicht bestätigt. Frag beim Shop nach der BIOS-Version.",

  ramTypeOk: (type: string) => `Der Arbeitsspeicher ist ${type} und passt zu den anderen Teilen.`,
  ramTypeBoard: (ram: string, board: string) =>
    `Der Arbeitsspeicher ist ${ram}, das Mainboard braucht ${board}.`,
  ramTypeBoardFix: (board: string) => `Wähle ${board}-Arbeitsspeicher oder ein anderes Mainboard.`,
  ramTypeCpu: (ram: string, cpu: string[]) =>
    `Der Arbeitsspeicher ist ${ram}, der Prozessor unterstützt nur ${list(cpu)}.`,
  ramTypeCpuFix: (cpu: string[]) => `Wähle ${either(cpu)}-Arbeitsspeicher oder einen anderen Prozessor.`,
  ramTypeUnknown: "Die Speichergeneration (DDR4 oder DDR5) ist nicht bei allen Teilen erfasst.",
  ramTypeUnknownFix: "Prüfe die Speichergeneration in den Angaben der Hersteller.",

  moduleOk: (type: string) => `Die Bauform ${type} passt zum Mainboard.`,
  moduleMismatch: (ram: string, board: string) =>
    `Die Speichermodule sind ${ram}, das Mainboard hat Steckplätze für ${board}.`,
  moduleMismatchFix: (board: string) => `Wähle Module in der Bauform ${board} oder ein anderes Mainboard.`,
  moduleUnknown: "Die Bauform der Speichermodule oder der Steckplätze ist nicht erfasst.",
  moduleUnknownFix: "Prüfe in den Angaben, ob Module und Steckplätze dieselbe Bauform haben (DIMM oder SO-DIMM).",

  ramSlotsOk: (modules: number, slots: number) => `Speichermodule: ${modules} von ${slots} Steckplätzen belegt.`,
  ramSlotsTooMany: (modules: number, slots: number) =>
    `${modules} Speichermodule brauchen mehr Steckplätze, als das Mainboard hat (${slots}).`,
  ramSlotsTooManyFix: (slots: number) =>
    `Nimm zusammen höchstens ${slots} Module oder ein Mainboard mit mehr Steckplätzen.`,
  ramSlotsUnknown: "Die Zahl der Speichermodule oder Steckplätze ist nicht erfasst.",
  ramSlotsUnknownFix: "Vergleiche die Zahl der Module im Kit mit den Steckplätzen im Handbuch des Mainboards.",

  ramSizeOk: (total: number, max: number) => `${total} GB Arbeitsspeicher, das Mainboard erlaubt ${max} GB.`,
  ramSizeTooBig: (total: number, max: number) =>
    `${total} GB Arbeitsspeicher sind zu viel, das Mainboard erlaubt höchstens ${max} GB.`,
  ramSizeTooBigFix: (max: number) => `Nimm zusammen höchstens ${max} GB oder ein Mainboard, das mehr erlaubt.`,
  ramSizeUnknown: "Die Kapazität des Speichers oder das Maximum des Mainboards ist nicht erfasst.",
  ramSizeUnknownFix: "Vergleiche die Kapazität mit dem Maximum in den Angaben zum Mainboard.",

  graphicsIntegrated: "Ohne Grafikkarte läuft das Bild über die Grafikeinheit im Prozessor.",
  graphicsMissing:
    "Dieser Prozessor hat keine Grafikeinheit. Ohne Grafikkarte bleibt der Bildschirm schwarz.",
  graphicsMissingFix: "Wähle eine Grafikkarte oder einen Prozessor mit Grafikeinheit.",
  graphicsUnknown: "Ob der Prozessor eine Grafikeinheit hat, ist nicht erfasst.",
  graphicsUnknownFix: "Prüfe die Angaben zum Prozessor oder wähle eine Grafikkarte.",

  videoOk: (outputs: string[]) => `Das Bild kommt über das Mainboard: ${list(outputs)}.`,
  videoMissing: "Das Mainboard hat keinen Bildausgang für die Grafikeinheit im Prozessor.",
  videoMissingFix: "Wähle ein Mainboard mit Bildausgang oder eine Grafikkarte.",
  videoUnknown: "Welche Bildausgänge das Mainboard hat, ist nicht erfasst.",
  videoUnknownFix: "Prüfe die Anschlüsse in den Angaben zum Mainboard. Mit einer Grafikkarte spielt das keine Rolle.",

  missingParts: (categories: Category[]) =>
    `Es fehlt noch: ${list(categories.map((category) => categoryNames[category]))}.`,
  coolerIncludedUnknown: "Ob dem Prozessor ein Kühler beiliegt, ist nicht erfasst.",
  coolerIncludedUnknownFix: "Prüfe beim Shop, ob ein Kühler beiliegt, oder wähle einen CPU-Kühler.",

  boardFormOk: (form: string) => `Das ${form}-Mainboard passt ins Gehäuse.`,
  boardFormMismatch: (form: string, supported: string[]) =>
    supported.length
      ? `Das ${form}-Mainboard passt nicht in dieses Gehäuse. Möglich: ${list(supported)}.`
      : `Das ${form}-Mainboard passt nicht in dieses Gehäuse.`,
  boardFormMismatchFix: (form: string, supported: string[]) =>
    supported.length
      ? `Wähle ein Gehäuse für ${form}-Mainboards oder ein Mainboard im Format ${either(supported)}.`
      : `Wähle ein Gehäuse für ${form}-Mainboards.`,
  boardTooWide: (width: number, limit: number) =>
    `Das E-ATX-Mainboard ist ${width} mm breit, das Gehäuse nimmt E-ATX nur bis ${limit} mm auf.`,
  boardTooWideFix: (limit: number) => `Wähle ein Mainboard bis ${limit} mm Breite oder ein breiteres Gehäuse.`,
  boardWidthUnknown: (limit: number) =>
    `Das Gehäuse nimmt E-ATX nur bis ${limit} mm Breite auf, die Breite des Mainboards ist nicht erfasst.`,
  boardWidthUnknownFix: "Prüfe die Breite des Mainboards beim Hersteller.",
  boardFormUnknown: "Der Formfaktor von Mainboard oder Gehäuse ist nicht erfasst.",
  boardFormUnknownFix: "Prüfe die unterstützten Formate in den Angaben zum Gehäuse.",

  gpuLengthOk: (spare: number) => `Die Grafikkarte passt ins Gehäuse, ${spare} mm bleiben frei.`,
  gpuLengthOkRadiator: (spare: number) =>
    `Die Grafikkarte passt auch mit Radiator vorne, ${spare} mm bleiben frei.`,
  gpuLengthOkReduced: (spare: number, reduced: number, full: number) =>
    `Die Grafikkarte passt, ${spare} mm bleiben frei. Mit Radiator vorne sind es ${reduced} statt ${full} mm Platz.`,
  gpuTooLong: (over: number) => `Diese Grafikkarte ist ${over} mm zu lang für dieses Gehäuse.`,
  gpuTooLongFix: (needed: number) => `Wähle ein Gehäuse mit mindestens ${needed} mm Platz oder eine kürzere Grafikkarte.`,
  gpuTooLongRadiator: (over: number) => `Mit Radiator vorne wäre die Grafikkarte ${over} mm zu lang.`,
  gpuTooLongReduced: (over: number, reduced: number, full: number) =>
    `Mit Radiator vorne sind es ${reduced} statt ${full} mm Platz, die Grafikkarte wäre ${over} mm zu lang.`,
  gpuTooLongRadiatorFix:
    "Montiere den Radiator oben, falls das Gehäuse das zulässt, oder wähle ein Gehäuse mit mehr Platz.",
  gpuLengthUnknown: "Die Länge der Grafikkarte oder der Platz im Gehäuse ist nicht erfasst.",
  gpuLengthUnknownFix: "Vergleiche die Länge der Karte mit den Angaben zum Gehäuse.",
  gpuLengthRadiatorUnknown: "Wie viel Platz die Grafikkarte mit Radiator vorne hat, ist nicht erfasst.",
  gpuLengthRadiatorUnknownFix:
    "Montiere den Radiator oben, falls das Gehäuse das zulässt, oder prüfe die Angaben zum Gehäuse.",

  gpuSlotsOk: (slots: number, max: number) => `Die Grafikkarte belegt ${slots} von ${max} möglichen Steckplätzen.`,
  gpuTooThick: (slots: number, max: number) =>
    `Die Grafikkarte belegt ${slots} Steckplätze, das Gehäuse sieht höchstens ${max} vor.`,
  gpuTooThickFix: "Wähle ein Gehäuse mit mehr Steckplätzen oder eine flachere Grafikkarte.",
  gpuSlotsUnknown: "Die Dicke der Grafikkarte oder der Platz im Gehäuse ist nicht erfasst.",
  gpuSlotsUnknownFix: "Prüfe die Dicke der Karte und die freien Steckplätze in den Angaben der Hersteller.",

  coolerSocketOk: (socket: string) => `Der Kühler lässt sich auf dem Sockel ${socket} montieren.`,
  coolerSocketMismatch: (socket: string) => `Der Kühler hat keine Halterung für den Sockel ${socket}.`,
  coolerSocketMismatchFix: (socket: string) =>
    `Wähle einen Kühler für den Sockel ${socket} oder frag beim Hersteller nach einem Montagesatz.`,
  coolerSocketUnknown: "Die unterstützten Sockel des Kühlers oder der Sockel des Prozessors sind nicht erfasst.",
  coolerSocketUnknownFix: "Prüfe die unterstützten Sockel beim Hersteller des Kühlers.",

  coolerHeightOk: (spare: number) => `Der Kühler passt ins Gehäuse, ${spare} mm bleiben frei.`,
  coolerTooTall: (over: number) => `Dieser Kühler ist ${over} mm zu hoch für dieses Gehäuse.`,
  coolerTooTallFix: (available: number) =>
    `Wähle einen Kühler bis ${available} mm Höhe oder ein Gehäuse mit mehr Platz.`,
  coolerWithoutSideBracket: (reduced: number, full: number) =>
    `Der Kühler passt nur ohne die seitliche Lüfterhalterung im Gehäuse. Mit ihr sind es ${reduced} statt ${full} mm Platz.`,
  coolerWithoutSideBracketFix: (reduced: number) =>
    `Lass die Lüfterhalterung weg oder wähle einen Kühler bis ${reduced} mm Höhe.`,
  coolerHeightUnknown: "Die Höhe des Kühlers oder der Platz im Gehäuse ist nicht erfasst.",
  coolerHeightUnknownFix: "Vergleiche die Kühlerhöhe mit den Angaben zum Gehäuse.",

  ramClearanceOk: (spare: number) => `Der Arbeitsspeicher passt unter den Kühler, ${spare} mm bleiben frei.`,
  ramNotCovered: "Der Kühler ragt nicht über den Arbeitsspeicher, die Höhe der Module spielt keine Rolle.",
  ramTooTall: (over: number) => `Der Arbeitsspeicher ist ${over} mm zu hoch für den Platz unter dem Kühler.`,
  ramTooTallFix: (available: number) =>
    `Wähle Module bis ${available} mm Höhe oder einen anderen Kühler. Manchmal lässt sich auch der Lüfter höher setzen.`,
  ramClearanceUnknown: "Die Höhe der Speichermodule oder der Freiraum unter dem Kühler ist nicht erfasst.",
  ramNotCheckedAio: "Bei dieser Wasserkühlung ist die RAM-Höhe nicht geprüft. Der Kühlkopf ragt in der Regel nicht über die Module.",
  ramClearanceUnknownFix: "Prüfe beim Hersteller des Kühlers, wie hoch die Module sein dürfen.",

  radiatorOk: (size: number, position: MountPosition) =>
    `Das Gehäuse nimmt den ${size}-mm-Radiator ${mountNames[position]} auf.`,
  radiatorTooThick: (thickness: number, max: number) =>
    `Radiator und Lüfter sind zusammen ${thickness} mm dick, oben haben höchstens ${max} mm Platz.`,
  radiatorTooThickFix: "Wähle eine Wasserkühlung mit dünnerem Radiator oder ein anderes Gehäuse.",

  fanMountsOk: "Alle gewählten Lüfter finden einen freien Platz im Gehäuse.",
  fansTooMany: (count: number) =>
    count === 1
      ? "Für 1 Lüfter bleibt kein freier Platz. Radiator und mitgelieferte Lüfter sind eingerechnet."
      : `Für ${count} Lüfter bleibt kein freier Platz. Radiator und mitgelieferte Lüfter sind eingerechnet.`,
  fansTooManyFix: "Nimm weniger Lüfter oder ersetze mitgelieferte.",
  fanSizeUnknown: "Die Grösse eines Lüfters ist nicht erfasst.",
  fanMountsUnknown: "Welche Lüfterplätze das Gehäuse hat oder was mitgeliefert wird, ist nicht erfasst.",
  fanMountsUnknownFix: "Prüfe die Lüfterplätze in den Angaben zum Gehäuse.",

  verticalOk: "Das Gehäuse nimmt die Grafikkarte auch hochkant auf.",
  verticalNeedsKit: "Für den Einbau hochkant brauchst du eine Riser-Halterung, sie liegt dem Gehäuse nicht bei.",
  verticalHasSlots:
    "Das Gehäuse hat Plätze für den Einbau hochkant. Ob eine Riser-Halterung beiliegt, ist nicht erfasst.",
  verticalTooThick: (slots: number, max: number) =>
    `Die Grafikkarte belegt ${slots} Steckplätze, hochkant sind höchstens ${max} vorgesehen.`,
  verticalAirCooler:
    "Ein hoher Luftkühler kann der hochkanten Grafikkarte im Weg sein. Prüfe das in der Anleitung des Gehäuses.",
  verticalMissing: "Das Gehäuse sieht keinen Einbau hochkant vor.",
  verticalMissingFix: "Baue die Grafikkarte liegend ein oder wähle ein anderes Gehäuse.",
  verticalUnknown: "Ob das Gehäuse die Grafikkarte hochkant aufnimmt, ist nicht erfasst.",
  verticalUnknownFix: "Prüfe das beim Gehäuse, oder baue die Grafikkarte liegend ein.",
  radiatorMismatch: (size: number, supported: number[]) =>
    supported.length
      ? `Der ${size}-mm-Radiator passt nicht. Das Gehäuse unterstützt ${list(supported.map((mm) => `${mm} mm`))}.`
      : `Der ${size}-mm-Radiator passt nicht. Das Gehäuse hat keinen Radiatorplatz.`,
  radiatorMismatchFix: (supported: number[]) =>
    supported.length
      ? `Wähle eine Wasserkühlung mit ${either(supported.map((mm) => `${mm}`))} mm Radiator oder ein anderes Gehäuse.`
      : "Wähle einen Luftkühler oder ein Gehäuse mit Radiatorplatz.",
  radiatorExtraBracket: (size: number) => `Für den ${size}-mm-Radiator braucht das Gehäuse eine zusätzliche Halterung.`,
  radiatorExtraBracketFix: "Prüfe, ob sie beiliegt, oder wähle einen kleineren Radiator.",
  radiatorUnknown: "Die Radiatorgrösse oder die Radiatorplätze im Gehäuse sind nicht erfasst.",
  radiatorUnknownFix: "Prüfe die Radiatorplätze in den Angaben zum Gehäuse.",

  powerOk: (wattage: number, load: number) =>
    `Das Netzteil liefert ${wattage} W bei geschätzt ${load} W Last.`,
  powerTooLow: (wattage: number, load: number) =>
    `Das Netzteil liefert nur ${wattage} W, die geschätzte Last ist ${load} W.`,
  powerBelowGpuAdvice: (wattage: number, advised: number) =>
    `Das Netzteil hat ${wattage} W. Für diese Grafikkarte empfiehlt der Hersteller ${advised} W.`,
  powerLittleReserve: (wattage: number, advised: number) =>
    `Wenig Reserve: Das Netzteil hat ${wattage} W, empfohlen sind ${advised} W.`,
  powerNeeded: (watts: number) => `Wähle ein Netzteil mit mindestens ${watts} W.`,
  powerUnknown: "Die Leistungsdaten reichen nicht, um das Netzteil zu prüfen.",
  powerUnknownFix: "Prüfe die Leistungsangaben von Prozessor, Grafikkarte und Netzteil.",
  powerNoCpuFix: "Wähle einen Prozessor, damit sich die Last schätzen lässt.",
  powerGpuAdviceUnknown: (wattage: number, load: number) =>
    `${wattage} W reichen für geschätzt ${load} W Last. Die Herstellerempfehlung zur Grafikkarte ist nicht erfasst.`,
  powerGpuAdviceUnknownFix: "Prüfe die Netzteil-Empfehlung auf der Seite zur Grafikkarte.",

  plugsOk: "Das Netzteil hat alle Stromstecker für die Grafikkarte.",
  plugsMissing: (type: string, needed: number, available: number) =>
    `Die Grafikkarte braucht ${needed} × ${type}, das Netzteil hat ${available}.`,
  plugsMissingFix: (type: string, needed: number) =>
    `Wähle ein Netzteil mit ${needed} × ${type} oder eine Grafikkarte mit anderen Anschlüssen.`,
  plugsAdapter: "Das Netzteil hat keinen passenden 12V-2x6-Stecker.",
  plugsAdapterFix:
    "Prüfe, ob der Grafikkarte ein Adapter beiliegt und die 8-Pin-Stecker dafür reichen, oder wähle ein Netzteil mit 12V-2x6.",
  plugsUnknown: "Die Stromstecker von Grafikkarte oder Netzteil sind nicht erfasst.",
  plugsUnknownFix: "Vergleiche die Stecker in den Angaben zu Netzteil und Grafikkarte.",

  psuFormOk: (form: string) => `Das Netzteil im Format ${form} passt ins Gehäuse.`,
  psuFormMismatch: (form: string, supported: string[]) =>
    supported.length
      ? `Das Gehäuse nimmt kein ${form}-Netzteil auf. Möglich: ${list(supported)}.`
      : `Das Gehäuse nimmt kein ${form}-Netzteil auf.`,
  psuFormMismatchFix: (supported: string[]) =>
    supported.length
      ? `Wähle ein Netzteil im Format ${either(supported)} oder ein anderes Gehäuse.`
      : "Wähle ein anderes Gehäuse.",
  psuFormUnknown: "Das Format des Netzteils oder des Gehäuses ist nicht erfasst.",
  psuFormUnknownFix: "Prüfe das Format in den Angaben zu Netzteil und Gehäuse.",

  psuWithOneTray: (reduced: number, full: number) =>
    `Das Netzteil passt nur mit einem Festplattenschlitten. Mit zweien sind es ${reduced} statt ${full} mm Platz.`,
  psuWithOneTrayFix: (reduced: number) =>
    `Nimm einen Festplattenschlitten heraus oder wähle ein Netzteil bis ${reduced} mm Länge.`,
  psuLengthOk: (spare: number) => `Das Netzteil passt ins Gehäuse, ${spare} mm bleiben frei.`,
  psuTooLong: (over: number) => `Dieses Netzteil ist ${over} mm zu lang für dieses Gehäuse.`,
  psuTooLongFix: (available: number) =>
    `Wähle ein Netzteil bis ${available} mm Länge oder ein Gehäuse mit mehr Platz.`,
  psuLengthUnknown: "Die Länge des Netzteils oder der Platz im Gehäuse ist nicht erfasst.",
  psuLengthUnknownFix: "Vergleiche die Länge des Netzteils mit den Angaben zum Gehäuse.",

  m2Ok: (drives: number, slots: number) => `M.2-SSDs: ${drives} von ${slots} Steckplätzen belegt.`,
  m2TooMany: (drives: number, slots: number) =>
    `${drives} M.2-SSDs brauchen mehr Steckplätze, als das Mainboard hat (${slots}).`,
  m2TooManyFix: (slots: number) =>
    slots > 0
      ? `Nimm höchstens ${slots} M.2-SSDs oder ein Mainboard mit mehr Steckplätzen.`
      : "Wähle eine 2,5-Zoll-SSD oder ein Mainboard mit M.2-Steckplatz.",
  m2NoSlot: (name: string) =>
    `Die ${name} passt in keinen M.2-Steckplatz dieses Mainboards (Länge oder Protokoll).`,
  m2NoSlotFix: "Wähle eine SSD mit passender Länge und passendem Protokoll oder ein anderes Mainboard.",
  m2Conflict: "Die M.2-SSDs lassen sich nicht gleichzeitig auf passende Steckplätze verteilen.",
  m2ConflictFix: "Tausche eine der SSDs oder wähle ein anderes Mainboard.",
  m2Unknown: "Bauform, Länge oder Protokoll der SSD oder die M.2-Steckplätze sind nicht erfasst.",
  m2UnknownFix: "Prüfe die M.2-Steckplätze im Handbuch des Mainboards.",

  sataOk: (drives: number, ports: number) => `SATA-SSDs: ${drives} von ${ports} Anschlüssen belegt.`,
  sataOkShared: (drives: number, free: number, lost: number) =>
    `SATA-SSDs: ${drives} von ${free} nutzbaren Anschlüssen belegt, die M.2-Belegung schaltet ${sataPorts(lost)} ab.`,
  sataTooMany: (drives: number, ports: number) =>
    `${drives} SATA-SSDs brauchen mehr Anschlüsse, als das Mainboard hat (${ports}).`,
  sataTooManyFix: "Wähle M.2-SSDs oder ein Mainboard mit mehr SATA-Anschlüssen.",
  sataBlocked: (drives: number, free: number, lost: number) =>
    `Die M.2-Belegung schaltet ${sataPorts(lost)} ab. SATA-SSDs: ${drives}, nutzbare Anschlüsse: ${free}.`,
  sataBlockedFix: "Wähle ein Mainboard mit mehr freien SATA-Anschlüssen oder ersetze eine SATA-SSD durch eine M.2-SSD.",
  sataSharingUnknown: "Ob die M.2-SSDs SATA-Anschlüsse abschalten, ist nicht erfasst.",
  sataSharingUnknownFix: "Sieh im Handbuch des Mainboards nach, welche M.2-Steckplätze SATA-Anschlüsse abschalten.",
  sataSharingOpen: "Wie viele SATA-Anschlüsse frei bleiben, hängt davon ab, wo die M.2-SSDs stecken. Das lässt sich hier nicht bestimmen.",
  sataSharingOpenFix: "Kläre zuerst die M.2-SSDs und sieh im Handbuch nach, welche Steckplätze SATA-Anschlüsse abschalten.",
  sataUnknown: "Die Bauform der SSD oder die Zahl der SATA-Anschlüsse ist nicht erfasst.",
  sataUnknownFix: "Prüfe die Bauform der SSD und die SATA-Anschlüsse im Handbuch des Mainboards.",

  baysOk: (drives: number, bays: number) => `2,5-Zoll-SSDs: ${drives} von ${bays} Einbauplätzen belegt.`,
  baysTooMany: (drives: number, bays: number) =>
    `${drives} SSDs im 2,5-Zoll-Format brauchen mehr Einbauplätze, als das Gehäuse hat (${bays}).`,
  baysTooManyFix: "Wähle M.2-SSDs oder ein Gehäuse mit mehr Einbauplätzen.",
  baysUnknown: "Die Bauform der SSD oder die Zahl der 2,5-Zoll-Plätze ist nicht erfasst.",
  baysUnknownFix: "Prüfe in den Angaben zum Gehäuse, wie viele 2,5-Zoll-SSDs Platz haben.",
};
