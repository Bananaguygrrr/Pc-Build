import { describe, expect, it, vi } from "vitest";
import { getCatalog, getEntries, getPartDetail, getPostalCodes } from "./queries";

vi.mock("server-only", () => ({}));

describe("Abfragen", () => {
  it("liefert bewertete Angebote mit Verlauf", () => {
    const entry = getCatalog().entries.find((candidate) => candidate.cheapestOfferId !== null)!;
    const detail = getPartDetail(entry.part.slug);
    expect(detail?.entry).toBe(entry);
    expect(detail?.history.simulated).toBe(true);
    expect(detail?.history.days.length).toBeGreaterThan(30);
    expect(getPartDetail("gibt-es-nicht")).toBeNull();
    expect(getPostalCodes().length).toBeGreaterThan(3000);
  });

  it("wählt nach Kategorie und einzeln genannten Teilen, ohne Doppelte", () => {
    const entries = getEntries({ categories: ["cpu"], slugs: ["amd-ryzen-5-9600x", "noctua-nh-d15"] });
    expect(entries.map(({ part }) => part.category)).toEqual(["cooler", "cpu", "cpu", "cpu", "cpu"]);
    expect(getEntries({})).toEqual([]);
  });
});
