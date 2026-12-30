import type { CheckResult } from "@/domain/types";
import { builder } from "@/i18n/de/builder";

/** Die Masslinie: verfügbarer Platz mit Endstrichen, darauf das benötigte Mass. */
export function MassLine({ label, usedMm, availableMm }: NonNullable<CheckResult["clearance"]>) {
  const scale = Math.max(usedMm, availableMm) || 1;
  const fits = usedMm <= availableMm;
  const percent = (mm: number) => `${(mm / scale) * 100}%`;
  return (
    <figure className="m-0">
      <figcaption className="flex flex-wrap justify-between gap-x-3 text-sm">
        <span className="text-ink-2">{label}</span>
        <span className="font-mono">{builder.clearance(usedMm, availableMm)}</span>
      </figcaption>
      <div aria-hidden className="relative mt-1 h-3">
        <div className="absolute inset-y-0 left-0 border-x border-ink-3" style={{ width: percent(availableMm) }}>
          <div className="absolute inset-x-0 top-1/2 h-px bg-line-strong" />
        </div>
        <div
          className={`absolute left-0 top-1 h-1 ${fits ? "bg-accent" : "bg-high"}`}
          style={{ width: percent(usedMm) }}
        />
      </div>
      <p className={`text-right font-mono text-xs ${fits ? "text-ink-3" : "text-high"}`}>
        {fits ? builder.spare(availableMm - usedMm) : builder.over(usedMm - availableMm)}
      </p>
    </figure>
  );
}
