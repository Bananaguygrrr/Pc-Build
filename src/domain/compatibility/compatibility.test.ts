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
    [aio, part("case", { radiatorSizesMm: [240] })],
    "incompatible",
    [aio, part("case", { radiatorSizesMm: null })],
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
