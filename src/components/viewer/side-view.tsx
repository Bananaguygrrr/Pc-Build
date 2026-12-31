import type { Category } from "@/domain/types";
import { viewer as text } from "@/i18n/de/viewer";
import type { Outline } from "@/viewer3d";

const MARGIN = 20;

/** Seitenansicht ohne WebGL: jedes Teil als Umriss, das Gehäuse ohne Fläche. */
export function SideView({ outlines, problems }: { outlines: Outline[]; problems: ReadonlySet<Category> }) {
  if (outlines.length === 0) return null;
  const left = Math.min(...outlines.map((o) => o.x)) - MARGIN;
  const top = Math.min(...outlines.map((o) => o.y)) - MARGIN;
  const right = Math.max(...outlines.map((o) => o.x + o.width)) + MARGIN;
  const bottom = Math.max(...outlines.map((o) => o.y + o.height)) + MARGIN;
  return (
    <svg
      viewBox={`${left} ${top} ${right - left} ${bottom - top}`}
      role="img"
      aria-label={text.sideViewLabel}
      className="size-full"
    >
      {outlines.map(({ category, label, x, y, width, height }, i) => (
        <rect
          key={i}
          x={x}
          y={y}
          width={width}
          height={height}
          rx={4}
          vectorEffect="non-scaling-stroke"
          className={`${category === "case" ? "fill-none" : "fill-raised"} ${problems.has(category) ? "stroke-high" : "stroke-ink-3"}`}
        >
          <title>{label}</title>
        </rect>
      ))}
    </svg>
  );
}
