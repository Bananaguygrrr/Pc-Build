import type { ReactNode } from "react";
import type { CheckResult } from "@/domain/types";
import { builder } from "@/i18n/de/builder";
import { formatChf, tenths } from "@/i18n/format";

interface LineProps {
  label: ReactNode;
  used: number;
  available: number;
  value: string;
  rest: string;
}

/** Die Masslinie: verfügbarer Platz mit Endstrichen, darauf das benötigte Mass. */
function Line({ label, used, available, value, rest }: LineProps) {
  const scale = Math.max(used, available) || 1;
  const fits = used <= available;
  const percent = (amount: number) => `${(amount / scale) * 100}%`;
  return (
    <figure className="m-0">
      <figcaption className="flex flex-wrap justify-between gap-x-3 text-sm">
        <span className="text-ink-2">{label}</span>
        <span className="font-mono whitespace-nowrap">{value}</span>
      </figcaption>
      <div aria-hidden className="relative mt-1 h-3">
        <div className="absolute inset-y-0 left-0 border-x border-ink-3" style={{ width: percent(available) }}>
          <div className="absolute inset-x-0 top-1/2 h-px bg-line-strong" />
        </div>
        <div
          className={`absolute left-0 top-1 h-1 ${fits ? "bg-accent" : "bg-high"}`}
          style={{ width: percent(used) }}
        />
      </div>
      <p className={`text-right font-mono text-xs ${fits ? "text-ink-3" : "text-high"}`}>{rest}</p>
    </figure>
  );
}

export function MassLine({ label, usedMm, availableMm }: NonNullable<CheckResult["clearance"]>) {
  return (
    <Line
      label={label}
      used={usedMm}
      available={availableMm}
      value={builder.clearance(usedMm, availableMm)}
      rest={
        usedMm <= availableMm ? builder.spare(tenths(availableMm - usedMm)) : builder.over(tenths(usedMm - availableMm))
      }
    />
  );
}

interface BudgetLineProps {
  spentRappen: number;
  budgetRappen: number;
  /** Was die Summe nicht enthält, sonst leer. */
  note: string;
}

/** Dieselbe Linie für Geld: ausgegeben gegen das Budget. */
export function BudgetLine({ spentRappen, budgetRappen, note }: BudgetLineProps) {
  const difference = budgetRappen - spentRappen;
  const rest = difference >= 0 ? builder.budgetLeft(formatChf(difference)) : builder.budgetOver(formatChf(-difference));
  return (
    <Line
      label={<span className="font-mono whitespace-nowrap text-ink">{formatChf(spentRappen)}</span>}
      used={spentRappen}
      available={budgetRappen}
      value={builder.budgetOf(formatChf(budgetRappen))}
      rest={note ? `${rest}, ${note}` : rest}
    />
  );
}
