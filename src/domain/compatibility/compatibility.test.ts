import { describe, expect, it } from "vitest";
import type { Part } from "@/domain/types";
import { part } from "./fixtures";
import { checkCompatibility, estimatePower, overallStatus } from "./index";

const lines = (...parts: Part[]) => parts.map((item) => ({ part: item, quantity: 1 }));
const find = (id: string, ...parts: Part[]) => checkCompatibility(lines(...parts)).find((r) => r.id === id);

const aio = part("cooler", { kind: "aio", heightMm: null, radiatorMm: 360, ramClearanceMm: null });

// [Regel, passende Teile, problematische Teile, Status des Problems, Teile mit fehlenden Daten]
const cases: [string, Part[], Part[], "incompatible" | "warning", Part[]][] = [
  [
    "cpu-socket",
    [part("cpu"), part("motherboard")],
    [part("cpu", { socket: "LGA1700" }), part("motherboard")],
    "incompatible",
    [part("cpu", { socket: null }), part("motherboard")],
  ],
  [
    "ram-type",
    [part("ram"), part("motherboard"), part("cpu")],
    [part("ram", { ramType: "DDR4" }), part("motherboard")],
    "incompatible",
    [part("ram"), part("motherboard", { ramType: null })],
  ],
  [
    "ram-type",
    [part("ram"), part("cpu")],
    [part("ram"), part("cpu", { memoryTypes: ["DDR4"] })],
    "incompatible",
    [part("ram"), part("cpu", { memoryTypes: null })],
  ],
  [
    "ram-module",
    [part("ram"), part("motherboard")],
    [part("ram", { moduleType: "SO-DIMM" }), part("motherboard")],
    "incompatible",
    [part("ram", { moduleType: null }), part("motherboard")],
  ],
  [
    "ram-slots",
    [part("ram"), part("motherboard")],
    [part("ram", { modules: 8 }), part("motherboard")],
    "incompatible",
    [part("ram"), part("motherboard", { ramSlots: null })],
  ],
  [
    "ram-capacity",
    [part("ram"), part("motherboard")],
    [part("ram", { capacityGb: 192 }), part("motherboard")],
    "incompatible",
    [part("ram", { capacityGb: null }), part("motherboard")],
  ],
  [
    "board-form",
    [part("motherboard"), part("case")],
    [part("motherboard", { formFactor: "E-ATX" }), part("case")],
    "incompatible",
    [part("motherboard"), part("case", { boardForms: null })],
  ],
  [
    "gpu-length",
    [part("gpu"), part("case")],
    [part("gpu", {}, { lengthMm: 360 }), part("case")],
    "incompatible",
    [part("gpu", {}, { lengthMm: null }), part("case")],
  ],
  [
    "gpu-slots",
    [part("gpu"), part("case")],
    [part("gpu", { slots: 3.5 }), part("case")],
    "warning",
    [part("gpu"), part("case", { maxGpuSlots: null })],
  ],
  [
    "cooler-socket",
    [part("cooler"), part("cpu")],
    [part("cooler", { sockets: ["AM4"] }), part("cpu")],
    "incompatible",
    [part("cooler", { sockets: null }), part("cpu")],
  ],
  [
    "cooler-height",
    [part("cooler"), part("case")],
    [part("cooler", { heightMm: 175 }), part("case")],
    "incompatible",
    [part("cooler"), part("case", { maxCoolerHeightMm: null })],
  ],
  [
    "ram-clearance",
    [part("ram"), part("cooler")],
    [part("ram", { heightMm: 44 }), part("cooler")],
    "warning",
    [part("ram", { heightMm: null }), part("cooler")],
  ],
  [
    "radiator",
    [aio, part("case")],
    [aio, part("case", { radiatorMounts: { front: [240] } })],
    "incompatible",
    [aio, part("case", { radiatorMounts: null })],
  ],
  [
    "psu-power",
    [part("psu"), part("cpu"), part("gpu")],
    [part("psu", { wattage: 450 }), part("cpu"), part("gpu")],
    "incompatible",
    [part("psu"), part("cpu", { maxPowerW: null }), part("gpu")],
  ],
  [
    "psu-plugs",
    [part("psu"), part("gpu")],
    [part("psu", { pcie8Pin: 1 }), part("gpu")],
    "incompatible",
    [part("psu", { pcie8Pin: null }), part("gpu")],
  ],
  [
    "psu-form",
    [part("psu"), part("case")],
    [part("psu", { formFactor: "SFX" }), part("case")],
    "incompatible",
    [part("psu", { formFactor: null }), part("case")],
  ],
  [
    "psu-length",
    [part("psu"), part("case")],
    [part("psu", {}, { lengthMm: 220 }), part("case")],
    "incompatible",
    [part("psu", {}, { lengthMm: null }), part("case")],
  ],
  [
    "ssd-m2",
    [part("ssd"), part("motherboard")],
    [part("ssd", { m2LengthMm: 42 }), part("motherboard")],
    "incompatible",
    [part("ssd", { protocol: null }), part("motherboard")],
  ],
  [
    "ssd-sata",
    [part("ssd", { formFactor: "2.5", protocol: "SATA" }), part("motherboard")],
    [part("ssd", { formFactor: "2.5", protocol: "SATA" }), part("motherboard", { sataPorts: 0 })],
    "incompatible",
    [part("ssd", { formFactor: null }), part("motherboard")],
  ],
  [
    "ssd-bays",
    [part("ssd", { formFactor: "2.5", protocol: "SATA" }), part("case")],
    [part("ssd", { formFactor: "2.5", protocol: "SATA" }), part("case", { driveBays25: 0 })],
    "incompatible",
    [part("ssd", { formFactor: "2.5", protocol: "SATA" }), part("case", { driveBays25: null })],
  ],
];

describe.each(cases)("%s", (id, good, bad, badStatus, missing) => {
  it("meldet passende Teile als kompatibel", () => expect(find(id, ...good)?.status).toBe("compatible"));
  it("meldet das Problem", () => expect(find(id, ...bad)?.status).toBe(badStatus));
  it("wertet fehlende Daten als unbekannt", () => expect(find(id, ...missing)?.status).toBe("unknown"));
  it("nennt bei Problem und Lücke, was zu tun ist", () => {
    for (const check of [find(id, ...bad), find(id, ...missing)]) {
      expect(check?.fix).toBeTruthy();
      expect(check?.swap?.length).toBeGreaterThan(0);
    }
  });
});

describe("Lösungswege", () => {
  it("nennt die nötige Netzteilleistung", () => {
    const check = find("psu-power", part("psu", { wattage: 450 }), part("cpu"), part("gpu"));
    expect(check).toMatchObject({ fix: "Wähle ein Netzteil mit mindestens 650 W.", swap: ["psu", "gpu"] });
  });

  it("schlägt zuerst den Tausch vor, der am nächsten liegt", () => {
    expect(find("gpu-length", part("gpu", {}, { lengthMm: 360 }), part("case"))?.swap).toEqual(["case", "gpu"]);
    expect(find("cpu-socket", part("cpu", { socket: "LGA1700" }), part("motherboard"))?.swap).toEqual([
      "motherboard",
      "cpu",
    ]);
  });

  it("nennt bei fehlenden Angaben nur die betroffenen Kategorien", () => {
    expect(find("gpu-slots", part("gpu"), part("case", { maxGpuSlots: null }))?.swap).toEqual(["case"]);
    expect(find("psu-plugs", part("psu", { pcie8Pin: null }), part("gpu"))?.swap).toEqual(["psu"]);
  });

  it("verlangt für fehlende Pflichtteile keine Lösung", () => {
    expect(find("missing-parts", part("cpu"))).not.toHaveProperty("fix");
  });
});

describe("Videoausgang", () => {
  const board = (videoOutputs: ["HDMI", "DisplayPort"] | [] | null) => part("motherboard", { videoOutputs });

  it("nennt die Ausgänge ohne Grafikkarte", () => {
    const check = find("video-output", part("cpu"), board(["HDMI", "DisplayPort"]));
    expect(check).toMatchObject({ status: "compatible", message: "Das Bild kommt über das Mainboard: HDMI und DisplayPort." });
  });

  it("unterscheidet keinen Ausgang von unbekannt", () => {
    expect(find("video-output", part("cpu"), board([]))).toMatchObject({
      status: "incompatible",
      swap: ["motherboard", "gpu"],
    });
    expect(find("video-output", part("cpu"), board(null))).toMatchObject({ status: "unknown" });
  });

  it("prüft nur, wenn das Bild aus dem Prozessor kommt", () => {
    expect(find("video-output", part("cpu"), board([]), part("gpu"))).toBeUndefined();
    expect(find("video-output", part("cpu", { integratedGraphics: false }), board([]))).toBeUndefined();
    expect(find("video-output", part("cpu", { integratedGraphics: null }), board([]))).toBeUndefined();
  });
});

describe("RAM und Kühler", () => {
  const tall = part("ram", { heightMm: 60 });

  it("begrenzt die Höhe nicht, wenn der Kühler den RAM nicht überragt", () => {
    const cooler = part("cooler", { coversRam: false, ramClearanceMm: null });
    expect(find("ram-clearance", tall, cooler)).toMatchObject({ status: "compatible" });
  });

  it("bleibt ohne Angabe beim Luftkühler unbekannt und nennt bei der AIO, dass nicht geprüft wird", () => {
    const air = part("cooler", { coversRam: null, ramClearanceMm: null });
    expect(find("ram-clearance", tall, air)?.status).toBe("unknown");
    expect(find("ram-clearance", tall, aio)).toMatchObject({ status: "info" });
  });
});

describe("Radiator vorne", () => {
  it("erklärt den kleineren Platz in Meldung und Masslinie", () => {
    const short = part("gpu", {}, { lengthMm: 280 });
    expect(find("gpu-length", short, part("case"), aio)).toMatchObject({
      message: "Die Grafikkarte passt, 20 mm bleiben frei. Mit Radiator vorne sind es 300 statt 355 mm Platz.",
      clearance: { label: "Länge der Grafikkarte, mit Radiator vorne 300 statt 355 mm" },
    });
    expect(find("gpu-length", part("gpu"), part("case"), aio)).toMatchObject({
      message: "Mit Radiator vorne sind es 300 statt 355 mm Platz, die Grafikkarte wäre 4 mm zu lang.",
      swap: ["case", "cooler", "gpu"],
    });
  });

  it("lässt den Hinweis weg, wenn der Radiator keinen Platz kostet", () => {
    const pcCase = part("case", { maxGpuLengthWithFrontRadiatorMm: 355 });
    expect(find("gpu-length", part("gpu"), pcCase, aio)?.clearance?.label).toBe("Länge der Grafikkarte");
  });

  it("meldet eine Karte, die auch ohne Radiator nicht passt, als zu lang", () => {
    const check = find("gpu-length", part("gpu", {}, { lengthMm: 360 }), part("case"), aio);
    expect(check).toMatchObject({ status: "incompatible", clearance: { availableMm: 355 } });
  });

  it("zieht nichts ab, wenn der Radiator nirgends Platz hat", () => {
    const pcCase = part("case", { radiatorMounts: { front: [240] } });
    const check = find("gpu-length", part("gpu", {}, { lengthMm: 320 }), pcCase, aio);
    expect(check).toMatchObject({ status: "compatible", clearance: { availableMm: 355 } });
  });
});

describe("Platzprüfung", () => {
  it("nennt die Überlänge und liefert die Masse für die Masslinie", () => {
    const check = find("gpu-length", part("gpu", {}, { lengthMm: 360 }), part("case"));
    expect(check?.message).toBe("Diese Grafikkarte ist 5 mm zu lang für dieses Gehäuse.");
    expect(check?.clearance).toMatchObject({ usedMm: 360, availableMm: 355 });
  });

  it.each([
    ["cooler-height", [part("cooler"), part("case")], 155, 170],
    ["psu-length", [part("psu"), part("case")], 150, 200],
    ["ram-clearance", [part("ram"), part("cooler")], 34, 40],
  ])("%s hat eine Masslinie", (id, parts, usedMm, availableMm) => {
    expect(find(id, ...parts)?.clearance).toMatchObject({ usedMm, availableMm });
  });

  it("warnt, wenn die Karte nur ohne Frontradiator passt", () => {
    const check = find("gpu-length", part("gpu"), part("case"), aio);
    expect(check).toMatchObject({ status: "warning", clearance: { availableMm: 300 } });
  });

  it("rechnet mit dem Radiator an der Front, wenn die Karte auch so passt", () => {
    const check = find("gpu-length", part("gpu", {}, { lengthMm: 280 }), part("case"), aio);
    expect(check).toMatchObject({ status: "compatible", clearance: { availableMm: 300 } });
  });

  it("kennt das Radiatormass nicht", () => {
    const pcCase = part("case", { maxGpuLengthWithFrontRadiatorMm: null });
    expect(find("gpu-length", part("gpu"), pcCase, aio)?.status).toBe("unknown");
  });
});

describe("Gehäuse mit Bedingungen", () => {
  // Wie beim Fractal North: weniger Platz mit Lüfterhalterung oder mit zwei Festplattenschlitten.
  const conditional = part("case", { coolerHeightWithSideBracketMm: 145, psuLengthWithTwoTraysMm: 120 });

  it.each([
    ["cooler-height", part("cooler", { heightMm: 140 }), 145],
    ["psu-length", part("psu", {}, { lengthMm: 110 }), 120],
  ])("%s rechnet mit dem kleineren Platz, wenn das Teil auch so passt", (id, item, availableMm) => {
    const check = find(id, item, conditional);
    expect(check).toMatchObject({ status: "compatible", clearance: { availableMm } });
    expect(check?.clearance?.label).toContain(`${availableMm} statt`);
  });

  it("warnt beim Kühler, der nur ohne Lüfterhalterung passt", () => {
    expect(find("cooler-height", part("cooler"), conditional)).toMatchObject({
      status: "warning",
      message:
        "Der Kühler passt nur ohne die seitliche Lüfterhalterung im Gehäuse. Mit ihr sind es 145 statt 170 mm Platz.",
      fix: "Lass die Lüfterhalterung weg oder wähle einen Kühler bis 145 mm Höhe.",
      swap: ["cooler", "case"],
      clearance: { usedMm: 155, availableMm: 145 },
    });
  });

  it("warnt beim Netzteil, das nur mit einem Festplattenschlitten passt", () => {
    expect(find("psu-length", part("psu"), conditional)).toMatchObject({
      status: "warning",
      message: "Das Netzteil passt nur mit einem Festplattenschlitten. Mit zweien sind es 120 statt 200 mm Platz.",
      swap: ["psu", "case"],
      clearance: { usedMm: 150, availableMm: 120 },
    });
  });

  it("bleibt unverträglich, wenn das Teil auch ohne die Bedingung nicht passt", () => {
    expect(find("cooler-height", part("cooler", { heightMm: 175 }), conditional)).toMatchObject({
      status: "incompatible",
      clearance: { availableMm: 170 },
    });
  });
});

describe("Grenzen mancher Gehäuse", () => {
  // Wie bei NZXT H5 Flow und Lian Li O11.
  const wideLimit = part("case", { boardForms: ["E-ATX", "ATX"], eAtxMaxWidthMm: 277 });
  const eAtx = (widthMm: number | null) => part("motherboard", { formFactor: "E-ATX" }, { widthMm });

  it.each([
    [277, "compatible"],
    [330, "incompatible"],
    [null, "unknown"],
  ])("prüft die Breite eines E-ATX-Mainboards (%s mm: %s)", (widthMm, status) => {
    expect(find("board-form", eAtx(widthMm), wideLimit)?.status).toBe(status);
  });

  it("nennt die Grenze und lässt ATX-Mainboards und Gehäuse ohne Grenze in Ruhe", () => {
    expect(find("board-form", eAtx(330), wideLimit)).toMatchObject({
      message: "Das E-ATX-Mainboard ist 330 mm breit, das Gehäuse nimmt E-ATX nur bis 277 mm auf.",
      swap: ["motherboard", "case"],
    });
    expect(find("board-form", part("motherboard"), wideLimit)?.status).toBe("compatible");
    expect(find("board-form", eAtx(330), part("case", { boardForms: ["E-ATX"] }))?.status).toBe("compatible");
  });

  it("weist auf die zusätzliche Halterung für einen Radiator hin", () => {
    const bracket = part("case", { radiatorMounts: { front: [280, 360] }, radiatorsWithExtraBracketMm: [360] });
    expect(find("radiator", aio, bracket)).toMatchObject({ status: "warning", swap: ["cooler", "case"] });
    expect(find("radiator", part("cooler", { kind: "aio", radiatorMm: 280 }), bracket)?.status).toBe("compatible");
  });
});

describe("Radiator, Lüfter und Grafikkarte hochkant", () => {
  const radiator = (thicknessMm: number | null) =>
    part("cooler", { kind: "aio", heightMm: null, radiatorMm: 240 }, { heightMm: thicknessMm });
  // Wie beim NZXT H5 Flow: oben nur 55 mm für Radiator samt Lüftern.
  const lowTop = part("case", { radiatorMounts: { top: [240] }, topRadiatorMaxMm: 55 });

  it("lehnt Radiatoren ab, die oben zu dick sind", () => {
    expect(find("radiator", radiator(38), lowTop)).toMatchObject({
      status: "incompatible",
      clearance: { usedMm: 63, availableMm: 55 },
    });
    expect(find("radiator", radiator(27), lowTop)).toMatchObject({
      status: "compatible",
      clearance: { usedMm: 52, availableMm: 55 },
    });
    expect(find("radiator", radiator(null), lowTop)?.status).toBe("unknown");
  });

  it("legt dicke Radiatoren vorne hin, wenn das Gehäuse auch dort Platz hat", () => {
    const both = part("case", { radiatorMounts: { top: [240], front: [240] }, topRadiatorMaxMm: 55 });
    expect(find("radiator", radiator(38), both)?.message).toContain("vorne");
    expect(find("radiator", radiator(27), both)?.message).toContain("oben");
  });

  it("zieht den Radiator nur ab, wenn er vorne sitzt", () => {
    const top = part("case", { radiatorMounts: { top: [360], front: [360] } });
    const long = part("gpu", {}, { lengthMm: 340 });
    expect(find("gpu-length", long, top, aio)).toMatchObject({
      status: "compatible",
      clearance: { availableMm: 355 },
    });
    expect(find("gpu-length", long, part("case"), aio)?.status).toBe("warning");
  });

  const fans = (quantity: number) => ({ part: part("fan"), quantity });
  const check = (items: { part: Part; quantity: number }[], id: string) =>
    checkCompatibility(items).find((r) => r.id === id);

  it("zählt Radiator und mitgelieferte Lüfter bei den Lüfterplätzen", () => {
    const pcCase = part("case", {
      radiatorMounts: { top: [360] },
      fanMounts: { rear: { "120": 1 }, top: { "120": 3 }, bottom: { "120": 3 } },
      includedFans: [{ position: "rear", sizeMm: 120, count: 1 }],
    });
    const items = [...lines(pcCase, aio)];
    expect(check([...items, fans(3)], "fan-mounts")?.status).toBe("compatible");
    expect(check([...items, fans(4)], "fan-mounts")).toMatchObject({
      status: "warning",
      message: "Für 1 Lüfter bleibt kein freier Platz. Radiator und mitgelieferte Lüfter sind eingerechnet.",
    });
    expect(check([...lines(part("case", { includedFans: null })), fans(1)], "fan-mounts")?.status).toBe("unknown");
    // Reicht nicht einmal das leere Gehäuse, steht das auch ohne Angabe zu den mitgelieferten Lüftern fest.
    const small = part("case", { includedFans: null, fanMounts: { rear: { "120": 1 } } });
    expect(check([...lines(small), fans(2)], "fan-mounts")?.status).toBe("warning");
  });

  it("nennt Unterschiede auf Zehntel Millimeter", () => {
    const tall = part("ram", { heightMm: 34.9 });
    expect(find("ram-clearance", tall, part("cooler", { ramClearanceMm: 32 }))?.message).toContain(" 2.9 mm ");
  });

  it("legt bei gemischten Grössen die grossen Lüfter zuerst", () => {
    const pcCase = part("case", {
      radiatorMounts: {},
      fanMounts: { front: { "120": 3, "140": 2 }, rear: { "120": 1 } },
    });
    const big = { part: part("fan", { sizeMm: 140 }), quantity: 2 };
    const small = { part: { ...part("fan"), slug: "klein" }, quantity: 1 };
    expect(check([...lines(pcCase), small, big], "fan-mounts")?.status).toBe("compatible");
  });

  it("prüft den Einbau hochkant nur, wenn er gewählt ist", () => {
    const vertical = (pcCase: Part, gpu: Part = part("gpu")) =>
      checkCompatibility(lines(gpu, pcCase), { gpuVertical: true }).find((r) => r.id === "gpu-vertical");

    expect(find("gpu-vertical", part("gpu"), part("case", { verticalGpu: "none" }))).toBeUndefined();
    expect(vertical(part("case", { verticalGpu: "none" }))?.status).toBe("incompatible");
    expect(vertical(part("case", { verticalGpu: null }))?.status).toBe("unknown");
    expect(vertical(part("case", { verticalGpu: "kit" }))?.status).toBe("info");
    expect(vertical(part("case"))?.status).toBe("compatible");
    expect(vertical(part("case", { maxVerticalGpuSlots: 2 }))?.status).toBe("warning");
  });

  it("weist hochkant neben einem Turmkühler auf den engen Platz hin, neben einer Wasserkühlung nicht", () => {
    const hint = (cooler: Part, gpuVertical: boolean) =>
      checkCompatibility(lines(part("gpu"), part("case"), cooler), { gpuVertical }).find((r) => r.id === "gpu-vertical-cooler");
    const air = part("cooler", { kind: "air", radiatorMm: null });

    expect(hint(air, true)?.status).toBe("info");
    expect(hint(air, false)).toBeUndefined();
    expect(hint(aio, true)).toBeUndefined();
  });
});

describe("BIOS und Grafik", () => {
  it("weist auf fehlende BIOS-Bestätigung hin", () => {
    const board = part("motherboard", { biosConfirmedCpus: [] });
    expect(find("cpu-bios", part("cpu"), board)?.status).toBe("info");
    expect(find("cpu-bios", part("cpu"), part("motherboard"))?.status).toBe("compatible");
  });

  it("meldet fehlende Grafik je nach Stand des Builds", () => {
    const cpu = part("cpu", { integratedGraphics: false });
    expect(find("graphics", cpu)?.status).toBe("warning");
    const rest = ["motherboard", "ram", "ssd", "psu", "case", "cooler"] as const;
    expect(find("graphics", cpu, ...rest.map((category) => part(category)))?.status).toBe("incompatible");
    expect(find("graphics", part("cpu", { integratedGraphics: null }))?.status).toBe("unknown");
    expect(find("graphics", part("cpu"))?.status).toBe("compatible");
    expect(find("graphics", cpu, part("gpu"))).toBeUndefined();
  });
});

describe("Pflichtteile", () => {
  it("meldet bei leerem Build nichts", () => {
    expect(checkCompatibility([])).toEqual([]);
    expect(overallStatus([])).toBe("unknown");
  });

  it("fasst fehlende Teile in einer Meldung zusammen", () => {
    expect(find("missing-parts", part("cpu"), part("motherboard"))?.categories).toEqual([
      "ram",
      "ssd",
      "psu",
      "case",
      "cooler",
    ]);
  });

  it("verlangt keinen Kühler, wenn einer beiliegt", () => {
    const boxed = part("cpu", { coolerIncluded: true });
    expect(find("missing-parts", boxed)?.categories).not.toContain("cooler");
    const unsure = part("cpu", { coolerIncluded: null });
    expect(find("missing-parts", unsure)?.categories).not.toContain("cooler");
    expect(find("cooler-included", unsure)?.status).toBe("unknown");
  });
});

describe("Netzteil", () => {
  it.each([
    [600, "warning", "Für diese Grafikkarte empfiehlt der Hersteller 650 W"],
    [750, "compatible", "geschätzt 500 W"],
  ])("bewertet %i W", (wattage, status, message) => {
    const check = find("psu-power", part("psu", { wattage }), part("cpu"), part("gpu"));
    expect(check?.status).toBe(status);
    expect(check?.message).toContain(message);
  });

  it("warnt bei wenig Reserve", () => {
    const gpu = part("gpu", { recommendedPsuW: 500 });
    const check = find("psu-power", part("psu", { wattage: 550 }), part("cpu"), gpu);
    expect(check?.message).toBe("Wenig Reserve: Das Netzteil hat 550 W, empfohlen sind 600 W.");
  });

  it("verlangt für 12V-2x6 ohne passenden Stecker einen Adapter", () => {
    const gpu = part("gpu", { pcie8Pin: 0, pcie12v2x6: 1 });
    expect(find("psu-plugs", part("psu", { pcie12v2x6: 0 }), gpu)?.status).toBe("warning");
    expect(find("psu-plugs", part("psu", { pcie12v2x6: 0, pcie8Pin: 0 }), gpu)?.status).toBe("incompatible");
  });

  it("schätzt Last und Empfehlung", () => {
    expect(estimatePower(lines(part("cpu"), part("gpu")))).toEqual({ loadW: 500, recommendedW: 650 });
    expect(estimatePower(lines(part("cpu")))).toEqual({ loadW: 240, recommendedW: 288 });
    expect(estimatePower(lines(part("cpu"), part("gpu", { tdpW: null })))).toEqual({
      loadW: null,
      recommendedW: null,
    });
    expect(estimatePower([])).toEqual({ loadW: null, recommendedW: null });
  });
});

describe("Laufwerke", () => {
  it("zählt die Menge und verteilt SSDs auf passende Plätze", () => {
    const board = { part: part("motherboard"), quantity: 1 };
    const run = (ssd: { part: Part; quantity: number }[]) =>
      checkCompatibility([board, ...ssd]).find((r) => r.id === "ssd-m2");

    expect(run([{ part: part("ssd"), quantity: 3 }])?.status).toBe("incompatible");
    // Die 80-mm-SSD darf nicht den einzigen Platz für 110 mm belegen.
    const long = part("ssd", { m2LengthMm: 110 });
    expect(run([{ part: part("ssd"), quantity: 1 }, { part: long, quantity: 1 }])?.status).toBe("compatible");
    expect(run([{ part: long, quantity: 2 }])?.status).toBe("incompatible");
  });
});

describe("SATA-Anschlüsse, die M.2 abschaltet", () => {
  type Sharing = { slot: number; disables: number; mode: "any" | "sata" }[] | null;
  const sata = part("ssd", { formFactor: "2.5", protocol: "SATA" });
  const run = (m2SataSharing: Sharing, m2: Part[], sataCount = 2) =>
    checkCompatibility([
      { part: part("motherboard", { m2SataSharing }), quantity: 1 },
      ...m2.map((drive) => ({ part: drive, quantity: 1 })),
      { part: sata, quantity: sataCount },
    ]).find((r) => r.id === "ssd-sata");
  const first: Sharing = [{ slot: 0, disables: 1, mode: "any" }];

  it("nimmt die günstigste Verteilung der M.2-SSDs", () => {
    // Eine SSD passt in beide Plätze, im zweiten schaltet sie nichts ab.
    expect(run(first, [part("ssd")])).toMatchObject({ status: "compatible", message: "SATA-SSDs: 2 von 2 Anschlüssen belegt." });
  });

  it("zieht abgeschaltete Anschlüsse ab", () => {
    expect(run(first, [part("ssd"), part("ssd")])).toMatchObject({
      status: "incompatible",
      message: "Die M.2-Belegung schaltet 1 SATA-Anschluss ab. SATA-SSDs: 2, nutzbare Anschlüsse: 1.",
      swap: ["ssd", "motherboard"],
    });
    expect(run(first, [part("ssd"), part("ssd")], 1)).toMatchObject({
      status: "compatible",
      message: "SATA-SSDs: 1 von 1 nutzbaren Anschlüssen belegt, die M.2-Belegung schaltet 1 SATA-Anschluss ab.",
    });
  });

  it("schaltet bei «sata» nur für SATA-SSDs im Platz ab", () => {
    const only: Sharing = [{ slot: 0, disables: 1, mode: "sata" }];
    expect(run(only, [part("ssd"), part("ssd")])?.status).toBe("compatible");
    // Die M.2-SATA-SSD passt nur in den ersten Platz.
    expect(run(only, [part("ssd", { protocol: "SATA" })])?.status).toBe("incompatible");
  });

  it("zählt ohne M.2-SSD alle Anschlüsse", () => {
    expect(run(null, [])?.status).toBe("compatible");
    expect(run(first, [])?.status).toBe("compatible");
  });

  it("bleibt unbekannt, wenn das Abschalten nicht erfasst oder nicht bestimmbar ist", () => {
    expect(run(null, [part("ssd")], 1)).toMatchObject({ status: "unknown", swap: ["motherboard"] });
    expect(run(first, [part("ssd", { m2LengthMm: null })], 1)?.status).toBe("unknown");
    expect(run(first, [part("ssd", { m2LengthMm: 42 })], 1)?.status).toBe("unknown");
  });
});

describe("Reihenfolge und Gesamtstatus", () => {
  it("stellt die schwersten Befunde voran", () => {
    const results = checkCompatibility(
      lines(part("cpu", { socket: "LGA1700" }), part("motherboard", { ramSlots: null })),
    );
    expect(results[0]?.status).toBe("incompatible");
    expect(overallStatus(results)).toBe("incompatible");
  });

  it("zeigt einen vollständigen, passenden Build als kompatibel", () => {
    const all = ["cpu", "motherboard", "ram", "gpu", "ssd", "psu", "case", "cooler"] as const;
    const results = checkCompatibility(lines(...all.map((category) => part(category))));
    expect(results.filter((r) => r.status !== "compatible")).toEqual([]);
    expect(overallStatus(results)).toBe("compatible");
  });
});
