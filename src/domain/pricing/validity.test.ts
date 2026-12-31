import { describe, expect, it } from "vitest";
import { ratingValidUntil } from "./validity";

const HOUR = 3_600_000;
const none = new Map<string, number>();
const offer = (observedAt: string) => ({ observedAt, source: "haendler" });
const until = (offers: ReturnType<typeof offer>[], now: string, limits = none) =>
  new Date(ratingValidUntil(offers, new Date(now), limits)).toISOString();

describe("ratingValidUntil", () => {
  it("gilt höchstens fünf Minuten", () => {
    expect(until([offer("2026-12-30T09:00:00Z")], "2026-12-30T10:00:00Z")).toBe("2026-12-30T10:05:00.000Z");
  });

  it("endet, sobald ein Angebot veraltet", () => {
    expect(until([offer("2026-12-28T10:03:00Z")], "2026-12-30T10:00:00Z")).toBe("2026-12-30T10:03:00.001Z");
    // Bereits veraltete Angebote ändern nichts mehr.
    expect(until([offer("2026-12-01T00:00:00Z")], "2026-12-30T10:00:00Z")).toBe("2026-12-30T10:05:00.000Z");
  });

  it.each([
    ["Winterzeit", "2026-12-30T22:58:00Z", "2026-12-30T23:00:00.000Z"],
    ["Sommerzeit", "2027-06-30T21:58:00Z", "2027-06-30T22:00:00.000Z"],
    ["Nacht vor der Sommerzeit", "2027-03-27T22:58:00Z", "2027-03-27T23:00:00.000Z"],
    ["Nacht nach der Umstellung", "2027-03-28T21:58:00Z", "2027-03-28T22:00:00.000Z"],
  ])("endet um Mitternacht in Zürich (%s)", (_, now, midnight) => {
    expect(until([], now)).toBe(midnight);
  });

  it("endet, wenn die Cache-Frist eines Angebots abläuft", () => {
    const limits = new Map([["haendler", 24 * HOUR]]);
    expect(until([offer("2026-12-29T10:02:00Z")], "2026-12-30T10:00:00Z", limits)).toBe("2026-12-30T10:02:00.001Z");
  });

  it("endet, wenn alte Verlaufstage aus der Cache-Frist fallen", () => {
    // Bei 36 Stunden rückt die Tagesgrenze jeweils um 12 Uhr Zürcher Zeit vor.
    const limits = new Map([["haendler", 36 * HOUR]]);
    expect(until([offer("2026-12-30T09:00:00Z")], "2026-12-30T10:58:00Z", limits)).toBe("2026-12-30T11:00:00.000Z");
  });
});
