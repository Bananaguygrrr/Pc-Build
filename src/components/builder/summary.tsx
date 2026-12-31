"use client";

import { MapPin } from "lucide-react";
import type { ReactNode } from "react";
import { updateSettings, useSettings } from "@/components/settings";
import { BudgetLine } from "@/components/shared/mass-line";
import { LOCATION_PANEL_ID } from "@/components/shared/offers";
import type { Basket, CheckResult } from "@/domain/types";
import { categoryNames } from "@/i18n/de";
import { builder } from "@/i18n/de/builder";
import { catalog as catalogTexts } from "@/i18n/de/catalog";
import { formatChf } from "@/i18n/format";
import { AmountInput } from "./amount-input";
import { OverallStatus } from "./compat-panel";
import { basketPrice, filterSummary, priceLabel, surcharge, type BasketPrice, type View } from "./view";

interface Props {
  /** `null`, solange nichts gewählt oder noch nicht alles geladen ist. */
  basket: Basket | null;
  variantLabel: string;
  /** Zum Vergleich, `null`, wenn die gewählte Variante die günstigste Mischung ist. */
  mix: Basket | null;
  checks: CheckResult[];
  view: View;
  actions: ReactNode;
  className: string;
}

export function Summary({ basket, variantLabel, mix, checks, view, actions, className }: Props) {
  const notChosen = checks.find((check) => check.id === "missing-parts")?.categories ?? [];
  const price = basket && basketPrice(basket, notChosen.length > 0);
  const extra = basket && mix ? surcharge(basket, mix) : null;
  // Ist ein Build gespeichert, ist der leere Zustand vor der Hydration falsch.
  const stored = view === "pending" ? "in-data-build:hidden" : "";

  return (
    <aside
      id="zusammenfassung"
      tabIndex={-1}
      aria-labelledby="summary-title"
      className={`scroll-mt-4 space-y-4 rounded-panel border border-line bg-surface p-4 ${className}`}
    >
      <div>
        <h2 id="summary-title" className="text-sm text-ink-2">
          {builder.summaryHeading}
        </h2>
        {view === "loading" ? (
          <p className="mt-2 text-sm text-ink-3">{catalogTexts.loading}</p>
        ) : view === "failed" ? (
          <p className="mt-2 text-sm text-fair">{catalogTexts.loadFailed}</p>
        ) : !basket ? (
          <>
            <p className={`mt-2 text-sm text-ink-3 ${stored}`}>{builder.noParts}</p>
            {view === "pending" && (
              <p className="mt-2 hidden text-sm text-ink-3 in-data-build:block">{catalogTexts.loading}</p>
            )}
          </>
        ) : !price ? (
          <p className="mt-2 text-sm text-fair">{builder.noAmount}</p>
        ) : (
          <>
            <p className={`mt-2 text-sm ${price.partial ? "text-fair" : "text-ink-3"}`}>{priceLabel(price)}</p>
            <p className="text-[32px] leading-10 font-medium">{formatChf(price.rappen)}</p>
            <p className="text-sm text-ink-3">{variantLabel}</p>
            <p className="text-sm text-ink-3">
              {basket.shippingRappen === null
                ? builder.shippingUnknown
                : basket.shippingRappen === 0
                  ? builder.shippingFree
                  : builder.shippingIncluded(formatChf(basket.shippingRappen))}
            </p>
            {extra !== null && (
              <p className="text-sm text-ink-2">
                {extra > 0
                  ? builder.moreThanMix(formatChf(extra))
                  : extra < 0
                    ? builder.lessThanMix(formatChf(-extra))
                    : builder.sameAsMix}
              </p>
            )}
            {basket.missingSlugs.length > 0 && (
              <p className="text-sm text-fair">{builder.partsWithoutOffer(basket.missingSlugs.length)}</p>
            )}
          </>
        )}
        {notChosen.length > 0 && (
          <p className="mt-1 text-sm text-ink-2">
            {builder.stillMissing(notChosen.map((category) => categoryNames[category]).join(", "))}
          </p>
        )}
        <p className="mt-1 text-xs text-ink-3">{builder.vat}</p>
      </div>

      <Budget price={price} />

      {basket && (
        <div className="flex flex-wrap items-center justify-between gap-x-3 border-t border-line pt-2">
          <OverallStatus checks={checks} />
          <a href="#kompatibilitaet" className="link inline-flex min-h-11 items-center text-sm">
            {builder.showChecks}
          </a>
        </div>
      )}
      {actions}
      <LocationLine />
    </aside>
  );
}

/** Budget als Betrag, dazu die Masslinie gegen die aktuelle Summe. */
function Budget({ price }: { price: BasketPrice | null }) {
  const { budgetRappen } = useSettings();
  const note = [price?.partial && builder.budgetPartial, price && !price.withShipping && builder.budgetWithoutShipping]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="space-y-2 border-t border-line pt-4">
      <label className="flex items-center justify-between gap-3 text-sm text-ink-2">
        {builder.budget}
        <AmountInput
          rappen={budgetRappen}
          max={100_000}
          className="w-32! text-right"
          onValue={(value) => updateSettings(() => ({ budgetRappen: value }))}
        />
      </label>
      {price && budgetRappen !== null && (
        <BudgetLine spentRappen={price.rappen} budgetRappen={budgetRappen} note={note} />
      )}
    </div>
  );
}

/** Aktueller Standort und Filter, ändern im Feld im Seitenkopf. */
function LocationLine() {
  const { location, filters } = useSettings();
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
      <p className="flex min-w-0 items-center gap-2 text-sm text-ink-2">
        <MapPin aria-hidden size={16} strokeWidth={1.5} className="shrink-0 text-ink-3" />
        {filterSummary(location, filters)}
      </p>
      <button type="button" className="btn ml-auto" popoverTarget={LOCATION_PANEL_ID}>
        {builder.locationButton}
      </button>
    </div>
  );
}
