import { describe, expect, it } from "vitest";
import { buildCsvExport, buildTextExport, type ExportRow } from "./export";

const row: ExportRow = {
  category: "Grafikkarte",
  name: "Karte",
  quantity: 2,
  shop: "Brack",
  priceRappen: 10050,
  shippingRappen: 900,
  url: "https://example.ch/karte",
  observedAt: "2026-12-30T08:00:00Z",
};

describe("CSV-Export", () => {
  it("trennt mit Semikolon, beginnt mit BOM und summiert Menge und Versand", () => {
    const csv = buildCsvExport([row]);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain('"Grafikkarte";"Karte";"2";"Brack";"100.50";"9.00";"https://example.ch/karte";');
    expect(csv).toContain('"Total inklusive Versand";"";"";"";"210.00"');
  });

  it.each(["=1+1", "+41", "-2", "@cmd", "\tx", "\rx"])("entschärft %j", (name) => {
    expect(buildCsvExport([{ ...row, name }])).toContain(`"'${name}"`);
  });

  it("verdoppelt Anführungszeichen", () => {
    expect(buildCsvExport([{ ...row, name: 'Lüfter 120"; leise' }])).toContain('"Lüfter 120""; leise"');
  });

  it.each([{ priceRappen: null }, { shippingRappen: null }])("lässt die Summe bei %o weg", (unknown) => {
    const rows = [row, { ...row, ...unknown }];
    expect(buildCsvExport(rows)).not.toContain("Total");
    expect(buildTextExport(rows)).not.toContain("Total");
  });
});

describe("Text-Export", () => {
  it("nennt unbekannte Werte beim Namen", () => {
    const text = buildTextExport([{ ...row, priceRappen: null, shippingRappen: null }]);
    expect(text).toContain("Brack, Preis unbekannt, Versand unbekannt");
  });
});
