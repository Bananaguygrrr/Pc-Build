import { describe, expect, it } from "vitest";
import { segments, ticks, windowDays } from "./chart-scale";

const days = [
  { day: "2026-12-24", totalRappen: 10_000 },
  { day: "2026-12-25", totalRappen: null },
  { day: "2026-12-26", totalRappen: 11_000 },
  { day: "2026-12-29", totalRappen: 12_000 },
];

describe("Preisverlauf", () => {
  it("hält fehlende Tage als Lücken im Fenster", () => {
    const window = windowDays(days, 6);
    expect(window[0]?.day).toBe("2026-12-24");
    expect(window).toHaveLength(6);
    expect(segments(window).map((segment) => segment.length)).toEqual([1, 1, 1]);
  });

  it("wählt runde Achsenwerte um den Bereich", () => {
    const values = ticks(28_900, 33_100);
    expect(values[0]).toBeLessThanOrEqual(28_900);
    expect(values.at(-1)).toBeGreaterThanOrEqual(33_100);
    expect(values.every((value) => value % 2000 === 0)).toBe(true);
  });

  it.each([
    [12_600, 12_600],
    [12_510, 12_590],
    [12_480, 12_720],
    [10_000, 10_700],
  ])("beschriftet auch kleine Schwankungen mit verschiedenen ganzen Franken (%i bis %i)", (min, max) => {
    const values = ticks(min, max);
    expect(values[0]).toBeLessThanOrEqual(min);
    expect(values.at(-1)).toBeGreaterThanOrEqual(max);
    expect(values.length).toBeGreaterThan(1);
    expect(values.every((value) => value % 100 === 0)).toBe(true);
  });
});
