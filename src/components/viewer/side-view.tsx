import type { Category } from "@/domain/types";
import { categoryNames } from "@/i18n/de";
import { viewer as text } from "@/i18n/de/viewer";
import type { Outline } from "@/viewer3d";

const MARGIN = 20;
/** Die grossen Teile sind beschriftet, in der Ecke, die sonst frei bleibt. */
const LABELS: Partial<Record<Category, "left" | "right">> = { motherboard: "right", cooler: "left", gpu: "left", psu: "left" };

/** Seitenansicht ohne WebGL: jedes Teil als Umriss, das Gehäuse ohne Fläche. `fill-none` wäre hier eine Farbe. */
export function SideView({ outlines, problems }: { outlines: Outline[]; problems: ReadonlySet<Category> }) {
  if (outlines.length === 0) return null;
  const left = Math.min(...outlines.map((o) => o.x)) - MARGIN;
  const top = Math.min(...outlines.map((o) => o.y)) - MARGIN;
  const right = Math.max(...outlines.map((o) => o.x + o.width)) + MARGIN;
  const bottom = Math.max(...outlines.map((o) => o.y + o.height)) + MARGIN;
  const size = (right - left) / 32;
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
          className={`${category === "case" ? "fill-transparent" : "fill-raised"} ${problems.has(category) ? "stroke-high" : "stroke-ink-3"}`}
        >
          <title>{label}</title>
        </rect>
      ))}
      {outlines.map(({ category, x, y, width, height }, i) => {
        const side = LABELS[category];
        return (
          side && (
            <text
              key={i}
              x={side === "left" ? x + size / 2 : x + width - size / 2}
              y={y + height - size / 2}
              textAnchor={side === "left" ? "start" : "end"}
              fontSize={size}
              className={problems.has(category) ? "fill-high" : "fill-ink-2"}
            >
              {categoryNames[category]}
            </text>
          )
        );
      })}
    </svg>
  );
}
