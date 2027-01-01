import type { ReactNode } from "react";
import { updateSettings, useSettings } from "@/components/settings";
import {
  CATEGORIES,
  type Basket,
  type Category,
  type CheckResult,
  type Part,
  type Shop,
  type SwapSuggestion,
} from "@/domain/types";
import { categoryNames } from "@/i18n/de";
import { builder } from "@/i18n/de/builder";
import { Problems } from "./problems";
import { Slot } from "./slot";
import { slotState } from "./view";

interface Props {
  /** Gewählte Kaufvariante, `null` ohne Teile. */
  basket: Basket | null;
  /** Auch die Teile der Tauschvorschläge. */
  parts: Map<string, Part>;
  shops: Shop[];
  checks: CheckResult[];
  problems: { check: CheckResult; solveIn: Category }[];
  fixes: Map<string, SwapSuggestion[]>;
  guided: boolean;
  open: Category | null;
  notice: (category: Category) => ReactNode;
  /** Warum ein Teil in der Variante kein Angebot hat. */
  missingNote: (slug: string) => string;
  onToggle: (category: Category) => void;
  onShow: (category: Category) => void;
  onPick: (category: Category, replaces?: string) => void;
  onAlternative: (category: Category) => void;
  onApply: (swap: SwapSuggestion, category: Category) => void;
  onRemove: (category: Category, slug: string) => void;
  onQuantity: (slug: string, quantity: number) => void;
}

/** Gilt für die Platzprüfung und die 3D-Ansicht. */
function VerticalOption() {
  const { gpuVertical } = useSettings();
  return (
    <label className="flex min-h-11 w-fit items-center gap-3 text-sm">
      <input
        type="checkbox"
        className="size-5 accent-accent"
        checked={gpuVertical}
        onChange={() => updateSettings((current) => ({ gpuVertical: !current.gpuVertical }))}
      />
      {builder.gpuVertical}
    </label>
  );
}

/** Alle Kategorien mit ihren Teilen und Befunden, in «Schritt für Schritt» mit Weiter und Zurück. */
export function PartList(props: Props) {
  const { basket, parts, shops, checks, problems, fixes, guided, open, notice, missingNote } = props;
  const step = open ?? "cpu";

  const chosenIn = (category: Category) =>
    (basket?.lines ?? []).flatMap(({ slug, quantity, offer }) => {
      const part = parts.get(slug)!;
      return part.category === category ? [{ part, quantity, offer, missing: offer ? "" : missingNote(slug) }] : [];
    });

  const problemsOf = (category: Category) =>
    problems
      .filter(({ check, solveIn }) => solveIn === category || check.categories.includes(category))
      .map(({ check, solveIn }) => {
        const here = solveIn === category;
        return { check, solveIn, here, swaps: here ? (fixes.get(check.id) ?? []) : [] };
      });

  function stepNav(category: Category) {
    const index = CATEGORIES.indexOf(category);
    const previous = CATEGORIES[index - 1];
    const next = CATEGORIES[index + 1];
    return (
      <div className="flex flex-wrap justify-between gap-2 border-t border-line pt-3">
        <button type="button" className="btn" disabled={!previous} onClick={() => previous && props.onShow(previous)}>
          {builder.back}
        </button>
        {next ? (
          <button type="button" className="btn btn-primary" onClick={() => props.onShow(next)}>
            {builder.next(categoryNames[next])}
          </button>
        ) : (
          <a href="#zusammenfassung" className="btn btn-primary">
            {builder.finish}
          </a>
        )}
      </div>
    );
  }

  return (
    <ul className="divide-y divide-line">
      {CATEGORIES.map((category) => {
        const chosen = chosenIn(category);
        const found = problemsOf(category);
        return (
          <li key={category} className="lg:py-1">
            <Slot
              category={category}
              chosen={chosen}
              state={slotState(category, chosen.length > 0, checks)}
              shops={shops}
              guided={guided}
              open={category === (guided ? step : open)}
              notice={notice(category)}
              problems={
                found.length > 0 && (
                  <Problems
                    problems={found}
                    parts={parts}
                    several={chosen.length > 1}
                    onApply={(swap) => props.onApply(swap, category)}
                    onAlternative={props.onAlternative}
                    onShow={props.onShow}
                  />
                )
              }
              option={category === "gpu" && chosen.length > 0 ? <VerticalOption /> : null}
              stepNav={guided && category === step ? stepNav(category) : null}
              onToggle={() => props.onToggle(category)}
              onPick={(replaces) => props.onPick(category, replaces)}
              onRemove={(slug) => props.onRemove(category, slug)}
              onQuantity={props.onQuantity}
            />
          </li>
        );
      })}
    </ul>
  );
}
