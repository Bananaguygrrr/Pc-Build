import type { Category } from "@/domain/types";

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LabelSpot {
  category: Category;
  text: string;
  x: number;
  /** Grundlinie der Schrift. */
  y: number;
}

/** Mittlere Zeichenbreite im Verhältnis zur Schriftgrösse, eher zu gross. */
const CHAR_WIDTH = 0.6;

const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

/**
 * Je Kategorie eine Beschriftung am grössten Umriss: die erste Ecke, die kein anderes Teil und keine frühere
 * Beschriftung belegt, sonst unten links. Ist der Umriss zu schmal, steht sie daneben. Das Gehäuse ist nur Rahmen
 * und zählt nicht.
 */
export function labelSpots(
  outlines: (Rect & { category: Category })[],
  names: Partial<Record<Category, string>>,
  size: number,
): LabelSpot[] {
  const parts = outlines.filter((outline) => outline.category !== "case");
  const taken: Rect[] = [];
  return (Object.entries(names) as [Category, string][]).flatMap(([category, text]) => {
    const [own] = parts.filter((part) => part.category === category).sort((a, b) => b.width * b.height - a.width * a.height);
    if (!own) return [];
    const width = text.length * size * CHAR_WIDTH;
    const inset = size / 2;
    const rows = [own.y + own.height - inset - size, own.y + inset];
    const columns =
      width + size <= own.width
        ? [own.x + inset, own.x + own.width - inset - width]
        : [own.x - inset - width, own.x + own.width + inset];
    const busy = [...parts.filter((part) => part !== own), ...taken];
    const spot = rows
      .flatMap((y) => columns.map((x): Rect => ({ x, y, width, height: size })))
      .find((candidate) => !busy.some((other) => overlaps(candidate, other))) ?? {
      x: own.x + inset,
      y: rows[0]!,
      width,
      height: size,
    };
    taken.push(spot);
    return [{ category, text, x: spot.x, y: spot.y + size * 0.8 }];
  });
}
