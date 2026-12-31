"use client";

import { useMemo, useState } from "react";
import { updateSettings, useSettings } from "@/components/settings";
import { LocationFilters } from "@/components/shared/location-filters";
import { COUNTRY } from "@/components/shared/offers";
import { starterBuilds } from "@/data/starter-builds";
import { calculateBuild } from "@/domain/build-totals";
import { checkCompatibility } from "@/domain/compatibility";
import { filterOffers } from "@/domain/location";
import { CATEGORIES, type BuildItem, type Catalog, type Category, type Part } from "@/domain/types";
import { categoryNames } from "@/i18n/de";
import { builder } from "@/i18n/de/builder";
import { formatChf } from "@/i18n/format";
import { Build3DView } from "./build-3d-view";
import { CategoryNav } from "./category-nav";
import { CompatPanel, OverallStatus } from "./compat-panel";
import { FavoriteForm } from "./favorite-form";
import { putPart, removePart, setQuantity, withParts } from "./items";
import { Picker } from "./picker";
import { OrderList, VariantList, basketAmount, isPriced, variantsOf } from "./purchase";
import { ShareExport } from "./share-export";
import { SharedNotice } from "./shared-notice";
import { Slot } from "./slot";

const MODES = [
  { guided: false, label: builder.modeList },
  { guided: true, label: builder.modeGuided },
];

const setItems = (change: (items: BuildItem[]) => BuildItem[]) =>
  updateSettings((current) => ({ items: change(current.items) }));

export function Builder({ catalog, shared }: { catalog: Catalog; shared: BuildItem[] | null }) {
  const { entries, shops, branches } = catalog;
  const settings = useSettings();
  const { filters, location, favorite } = settings;
  const [guided, setGuided] = useState(false);
  const [active, setActive] = useState<Category>("cpu");
  const [picker, setPicker] = useState<{ category: Category; replaces?: string } | null>(null);
  const [variantId, setVariantId] = useState<string | null>(null);

  const parts = useMemo(() => new Map<string, Part>(entries.map(({ part }) => [part.slug, part])), [entries]);
  const filtered = useMemo(
    () =>
      new Map(
        entries.map((entry) => [
          entry.part.slug,
          { ...entry, offers: filterOffers(entry.offers, filters, { shops, branches, location, country: COUNTRY }) },
        ]),
      ),
    [entries, filters, location, shops, branches],
  );

  const items = settings.items.filter((item) => parts.has(item.slug));
  const chosenParts = withParts(items, parts);
  const checks = checkCompatibility(chosenParts);
  const prices = calculateBuild(
    items.map((item) => ({ ...item, offers: filtered.get(item.slug)!.offers })),
    shops,
    favorite,
  );
  const variants = variantsOf(prices, shops, favorite);
  const variant = variants.find((candidate) => candidate.id === variantId) ?? variants[0]!;
  const { basket } = variant;

  const incompatible = checks.filter((check) => check.status === "incompatible");
  const filledCategories = new Set(chosenParts.map(({ part }) => part.category));
  const brokenCategories = new Set(incompatible.flatMap((check) => check.categories));
  const step = CATEGORIES.indexOf(active);
  const previous = CATEGORIES[step - 1];
  const next = CATEGORIES[step + 1];

  function goTo(category: Category) {
    setActive(category);
    requestAnimationFrame(() => document.getElementById(`slot-${category}`)?.focus());
  }

  return (
    <div>
      <h1 className="max-w-2xl text-[28px] leading-tight font-medium text-balance sm:text-4xl">{builder.title}</h1>
      <p className="mt-3 mb-8 max-w-xl text-ink-2">{builder.intro}</p>

      {shared && <SharedNotice shared={shared} parts={parts} />}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <section aria-labelledby="parts-title" className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="parts-title" className="text-lg font-medium">
              {builder.partsHeading}
            </h2>
            <div role="group" aria-label={builder.modeLabel} className="flex gap-1">
              {MODES.map((mode) => (
                <button
                  key={mode.label}
                  type="button"
                  aria-pressed={guided === mode.guided}
                  className="btn aria-pressed:border-accent aria-pressed:bg-raised"
                  onClick={() => setGuided(mode.guided)}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>

          {items.length === 0 ? (
            <div className="mt-4 rounded-panel border border-line bg-surface p-4">
              <p className="text-sm text-ink-2">{builder.emptyHint}</p>
              <button type="button" className="btn btn-primary mt-3" onClick={() => setItems(() => starterBuilds[0]!.items)}>
                {builder.loadExample}
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="btn mt-4"
              onClick={() => window.confirm(builder.clearConfirm) && setItems(() => [])}
            >
              {builder.clear}
            </button>
          )}

          <CategoryNav
            active={active}
            filled={filledCategories}
            broken={brokenCategories}
            onSelect={setActive}
            className={`mt-4 ${guided ? "" : "lg:hidden"}`}
          />
          {guided && <p className="mt-4 text-sm text-ink-3">{builder.step(step + 1, CATEGORIES.length)}</p>}

          <ul className="mt-2 divide-y divide-line">
            {CATEGORIES.map((category) => (
              <li key={category} className={`py-4 ${category === active ? "" : guided ? "hidden" : "hidden lg:block"}`}>
                <Slot
                  category={category}
                  chosen={basket.lines.flatMap(({ slug, quantity, offer }) => {
                    const part = parts.get(slug)!;
                    return part.category === category ? [{ part, quantity, offer }] : [];
                  })}
                  problems={incompatible.filter((check) => check.categories.includes(category))}
                  shops={shops}
                  explain={guided}
                  onPick={(replaces) => setPicker({ category, replaces })}
                  onRemove={(slug) => {
                    setItems((current) => removePart(current, slug));
                    goTo(category);
                  }}
                  onQuantity={(slug, quantity) => setItems((current) => setQuantity(current, slug, quantity))}
                />
              </li>
            ))}
          </ul>

          {guided && (
            <div className="flex flex-wrap justify-between gap-2 border-t border-line pt-4">
              <button type="button" className="btn" disabled={!previous} onClick={() => previous && goTo(previous)}>
                {builder.back}
              </button>
              {next ? (
                <button type="button" className="btn btn-primary" onClick={() => goTo(next)}>
                  {builder.next(categoryNames[next])}
                </button>
              ) : (
                <a href="#zusammenfassung" className="btn btn-primary">
                  {builder.finish}
                </a>
              )}
            </div>
          )}
          <Build3DView parts={chosenParts} checks={checks} />
        </section>

        <aside
          id="zusammenfassung"
          aria-labelledby="summary-title"
          className="space-y-6 rounded-panel border border-line bg-surface p-4 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:overflow-y-auto"
        >
          <div>
            <h2 id="summary-title" className="text-sm text-ink-2">
              {builder.summaryHeading}
            </h2>
            {items.length > 0 && !isPriced(basket) && <p className="mt-2 text-sm text-fair">{builder.noOffer}</p>}
            {isPriced(basket) && (
              <>
                <p className="mt-2 text-sm text-ink-3">
                  {basket.totalRappen === null ? builder.itemsOnly : builder.total}
                </p>
                <p className="text-[32px] leading-10 font-medium">{basketAmount(basket)}</p>
                <p className="text-sm text-ink-3">
                  {basket.shippingRappen === null
                    ? builder.shippingUnknown
                    : basket.shippingRappen === 0
                      ? builder.shippingFree
                      : builder.shippingIncluded(formatChf(basket.shippingRappen))}
                </p>
                {basket.missingSlugs.length > 0 && (
                  <p className="text-sm text-fair">{builder.soFar(basket.missingSlugs.length)}</p>
                )}
              </>
            )}
            <p className="mt-1 text-xs text-ink-3">{builder.vat}</p>
          </div>

          <CompatPanel checks={checks} parts={chosenParts} />

          {items.length > 0 && (
            <>
              <VariantList variants={variants} selected={variant.id} parts={parts} shops={shops} onSelect={setVariantId} />
              <OrderList basket={basket} shops={shops} parts={parts} />
              <ShareExport
                items={items}
                basket={basket}
                shops={shops}
                parts={parts}
                incompatible={incompatible.length > 0}
              />
            </>
          )}

          <FavoriteForm shops={shops} />
          <div className="border-t border-line pt-4">
            <LocationFilters />
          </div>
        </aside>
      </div>

      <div className="sticky bottom-0 z-10 -mx-4 mt-6 flex items-center justify-between gap-3 border-t border-line-strong bg-raised px-4 pt-2 pb-[max(8px,env(safe-area-inset-bottom))] sm:-mx-6 sm:px-6 lg:hidden">
        <div>
          {items.length > 0 && <p className="text-lg font-medium">{basketAmount(basket)}</p>}
          <OverallStatus checks={checks} empty={items.length === 0} />
        </div>
        <a href="#zusammenfassung" className="btn">
          {builder.overview}
        </a>
      </div>

      {picker && (
        <Picker
          category={picker.category}
          replaces={picker.replaces}
          entries={[...filtered.values()].filter(({ part }) => part.category === picker.category)}
          failed={false}
          onRetry={() => {}}
          items={items}
          parts={parts}
          shops={shops}
          onSelect={(part) => setItems((current) => putPart(current, parts, part, picker.replaces))}
          onClose={() => {
            setPicker(null);
            // Der Auslöser verschwindet, wenn ein leerer Platz gefüllt wurde.
            requestAnimationFrame(() => {
              if (document.activeElement === document.body) document.getElementById(`slot-${picker.category}`)?.focus();
            });
          }}
        />
      )}
    </div>
  );
}
