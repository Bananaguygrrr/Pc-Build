import { describe, expect, it } from "vitest";
import { formatChf, formatDateTime, formatDay, formatFrancs, formatKm } from "./format";

describe("Formate", () => {
  it("schreibt Franken wie das Schweizer Format von Intl, mit ’ als Trennzeichen", () => {
    const intl = new Intl.NumberFormat("de-CH", { style: "currency", currency: "CHF" });
    const amounts = [0, 5, 99, 100, 99_999, 100_000, 100_900, 1_234_560, 123_456_789, -500, -123_450];
    for (let rappen = 1; rappen < 3_000_000; rappen += 997) amounts.push(rappen);
    for (const rappen of amounts) {
      expect(formatChf(rappen)).toBe(intl.format(rappen / 100).replace(/\s/g, " ").replaceAll("'", "’"));
    }
  });

  it("schreibt ganze Franken und Kilometer", () => {
    expect([0, 49, 50, 100_900, 1_234_567].map(formatFrancs)).toEqual(["0", "0", "1", "1’009", "12’346"]);
    expect([0, 0.04, 2, 12.35].map(formatKm)).toEqual(["0", "0", "2", "12.4"]);
  });

  it("zeigt Daten in Schweizer Zeit, auch um die Zeitumstellung", () => {
    expect(formatDay("2026-12-31T23:30:00Z")).toBe("01.01.2027");
    expect(formatDay("2026-07-01")).toBe("01.07.2026");
    expect(formatDateTime("2026-07-01T10:05:00Z")).toBe("01.07.2026, 12:05 Uhr");

    const zone = { timeZone: "Europe/Zurich" } as const;
    const day = new Intl.DateTimeFormat("de-CH", { day: "2-digit", month: "2-digit", year: "numeric", ...zone });
    const time = new Intl.DateTimeFormat("de-CH", { hour: "2-digit", minute: "2-digit", ...zone });
    // Alle 7 Stunden 37 Minuten über acht Jahre, dazu jede Umstellung auf die Sekunde.
    const instants: number[] = [];
    for (let at = Date.UTC(2025, 0, 1); at < Date.UTC(2033, 0, 1); at += 27_420_000) instants.push(at);
    for (let year = 2025; year < 2033; year++) {
      for (const month of [2, 9]) {
        for (let date = 24; date <= 31; date++) instants.push(Date.UTC(year, month, date, 0, 59, 59), Date.UTC(year, month, date, 1));
      }
    }
    for (const at of instants) {
      expect(formatDateTime(new Date(at).toISOString())).toBe(`${day.format(at)}, ${time.format(at)} Uhr`);
    }
  });
});
