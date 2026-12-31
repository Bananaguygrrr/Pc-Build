import type { ReactNode } from "react";
import { keySpecs, partName } from "@/components/shared/specs";
import type { Part, SwapSuggestion } from "@/domain/types";
import { builder } from "@/i18n/de/builder";
import { catalog as catalogTexts } from "@/i18n/de/catalog";
import { formatChf } from "@/i18n/format";

interface RowProps {
  swap: SwapSuggestion;
  parts: Map<string, Part>;
  /** In der Liste über alle Kategorien nennt die Zeile auch das abgelöste Teil. */
  showFrom?: boolean;
  onApply: (swap: SwapSuggestion) => void;
}

/** Ein vorgeschlagener Tausch mit seinem Preisunterschied. */
export function SwapRow({ swap, parts, showFrom, onApply }: RowProps) {
  const to = parts.get(swap.to);
  if (!to) return null;
  const from = parts.get(swap.from);
  const fromName = from ? partName(from) : swap.from;
  const { savingRappen } = swap;
  // Wer schwarz und ohne Licht baut, soll vorher sehen, wenn ein Vorschlag daran etwas ändert.
  const newLook = [
    to.color && to.color !== from?.color ? `${catalogTexts.color}: ${catalogTexts.colors[to.color]}` : null,
    to.lighting && !from?.lighting ? builder.addsLighting : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2">
      <div className="min-w-0 flex-[1_1_10rem] text-sm">
        <p className="font-medium">{partName(to)}</p>
        {/* Die Werte, damit man sieht, was sich ändert, etwa weniger Kerne. */}
        <p className="text-ink-3">{keySpecs(to)}</p>
        {newLook && <p className="text-ink-2">{newLook}</p>}
        {showFrom && <p className="text-ink-3">{builder.insteadOf(fromName)}</p>}
        <p className={savingRappen > 0 ? "text-good" : "text-ink-3"}>
          {savingRappen > 0
            ? builder.saves(formatChf(savingRappen))
            : savingRappen < 0
              ? builder.costs(formatChf(-savingRappen))
              : builder.samePrice}
        </p>
      </div>
      <button
        type="button"
        className="btn ml-auto"
        aria-label={builder.applyNamed(fromName, partName(to))}
        onClick={() => onApply(swap)}
      >
        {builder.apply}
      </button>
    </li>
  );
}

interface Props {
  swaps: SwapSuggestion[];
  parts: Map<string, Part>;
  notice: ReactNode;
  /** Die Vergleichsteile liessen sich nicht laden. */
  failed: boolean;
  onRetry: () => void;
  onApply: (swap: SwapSuggestion) => void;
}

/** Günstigere Teile mit mindestens den erfassten Eckdaten, über den ganzen Build. */
export function CheaperSwaps({ swaps, parts, notice, failed, onRetry, onApply }: Props) {
  return (
    <section aria-labelledby="swaps-title">
      <h2 id="swaps-title" tabIndex={-1} className="scroll-mt-4 text-lg font-medium">
        {builder.cheaperHeading}
      </h2>
      {swaps.length > 0 && <p className="text-sm text-ink-3">{builder.cheaperHint}</p>}
      {notice}
      {failed && (
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <p className="text-sm text-fair">{builder.swapsFailed}</p>
          <button type="button" className="btn" onClick={onRetry}>
            {catalogTexts.retry}
          </button>
        </div>
      )}
      {swaps.length > 0 && (
        <ul className="mt-2 divide-y divide-line border-y border-line">
          {swaps.map((swap) => (
            <SwapRow key={`${swap.from}-${swap.to}`} swap={swap} parts={parts} showFrom onApply={onApply} />
          ))}
        </ul>
      )}
    </section>
  );
}
