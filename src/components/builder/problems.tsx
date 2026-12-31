import { CheckMessage } from "@/components/shared/status";
import type { Category, CheckResult, Part, SwapSuggestion } from "@/domain/types";
import { categoryNames } from "@/i18n/de";
import { builder } from "@/i18n/de/builder";
import { SwapRow } from "./swaps";

export interface Problem {
  check: CheckResult;
  /** Kategorie, bei der sich der Befund beheben lässt. */
  solveIn: Category;
  /** Steht diese Zeile bei `solveIn`? Nur dort gibt es Lösungen. */
  here: boolean;
  swaps: SwapSuggestion[];
}

interface Props {
  problems: Problem[];
  parts: Map<string, Part>;
  /** Mehrere Teile in der Kategorie: Welches weicht, wählt man mit «Ersetzen» in seiner Zeile. */
  several: boolean;
  onApply: (swap: SwapSuggestion) => void;
  onAlternative: (category: Category) => void;
  onShow: (category: Category) => void;
}

/** Befunde einer Kategorie, jeweils mit dem nächsten Schritt. */
export function Problems({ problems, parts, several, onApply, onAlternative, onShow }: Props) {
  return (
    <ul className="space-y-3">
      {problems.map(({ check, solveIn, here, swaps }) => (
        <li key={check.id} className="space-y-2">
          <CheckMessage status={check.status} message={check.message} fix={here ? check.fix : undefined} />
          <div className="space-y-2 pl-6">
            {here ? (
              <>
                {swaps.length > 0 && (
                  <div>
                    <p className="text-sm text-ink-3">{builder.alternatives}</p>
                    <ul className="divide-y divide-line">
                      {swaps.map((swap) => (
                        <SwapRow key={`${swap.from}-${swap.to}`} swap={swap} parts={parts} onApply={onApply} />
                      ))}
                    </ul>
                  </div>
                )}
                {!several && (
                  <button
                    type="button"
                    className="btn"
                    aria-label={`${builder.chooseAlternative}: ${categoryNames[solveIn]}`}
                    onClick={() => onAlternative(solveIn)}
                  >
                    {builder.chooseAlternative}
                  </button>
                )}
              </>
            ) : (
              <button type="button" className="btn" onClick={() => onShow(solveIn)}>
                {builder.solutionIn(categoryNames[solveIn])}
              </button>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
