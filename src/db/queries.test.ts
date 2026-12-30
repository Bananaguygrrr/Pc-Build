import { describe, expect, it, vi } from "vitest";
import { getCatalog, getPartDetail, getPostalCodes } from "./queries";

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: async () => {} }));

describe("Abfragen", () => {
  it("liefert bewertete Angebote mit Verlauf aus der Datenbank", { timeout: 60_000 }, async () => {
    const catalog = await getCatalog();
    const entry = catalog.entries.find((candidate) => candidate.cheapestOfferId !== null)!;
    const detail = await getPartDetail(entry.part.slug);
    expect(detail?.entry).toEqual(entry);
    expect(detail?.history.simulated).toBe(true);
    expect(detail?.history.days.length).toBeGreaterThan(30);
    expect(entry.offers[0]?.observedAt).toMatch(/^2026-12-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/);
    expect(await getPartDetail("gibt-es-nicht")).toBeNull();
    expect((await getPostalCodes()).length).toBeGreaterThan(3000);
  });
});
