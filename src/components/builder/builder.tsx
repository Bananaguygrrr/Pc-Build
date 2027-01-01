"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import { MARK_STORED_BUILD } from "@/components/settings";
import { partName } from "@/components/shared/specs";
import { encodeBuild } from "@/domain/share";
import {
  CATEGORIES,
  type BuildItem,
  type Category,
  type Part,
  type Shop,
  type SwapSuggestion,
} from "@/domain/types";
import { builder } from "@/i18n/de/builder";
import { catalog as catalogTexts } from "@/i18n/de/catalog";
import { viewer as viewerTexts } from "@/i18n/de/viewer";
import { formatChf } from "@/i18n/format";
import { CompatPanel, OverallStatus } from "./compat-panel";
import { focusLater } from "./focus";
import { putPart, removePart, setQuantity } from "./items";
import { PartList } from "./part-list";
import { SavedBuilds } from "./saved-builds";
import { SharedNotice } from "./shared-notice";
import { PartsSkeleton } from "./skeleton";
import { StartBuilds } from "./start-builds";
import { Summary } from "./summary";
import { useBuildData } from "./use-build-data";
import { useBuildUndo, type Place } from "./use-build-undo";
import { basketPrice, priceLabel, variantsOf, type StarterSummary } from "./view";

// Erst nötig, wenn ein Build steht oder ein Teil gesucht wird. So bleibt der erste Aufruf leicht.
const Picker = dynamic(() => import("./picker").then((module) => module.Picker));
const CheaperSwaps = dynamic(() => import("./swaps").then((module) => module.CheaperSwaps));
const VariantList = dynamic(() => import("./purchase").then((module) => module.VariantList));
const OrderList = dynamic(() => import("./purchase").then((module) => module.OrderList));
const FavoriteForm = dynamic(() => import("./favorite-form").then((module) => module.FavoriteForm));
const ShareExport = dynamic(() => import("./share-export").then((module) => module.ShareExport));

interface Props {
  shops: Shop[];
  starters: StarterSummary[];
  shared: BuildItem[] | null;
  sharedVertical: boolean;
}

export function Builder({ shops, starters, shared, sharedVertical }: Props) {
  const [guided, setGuided] = useState(false);
  // Auf dem Handy die aufgeklappte Kategorie, in «Schritt für Schritt» der aktuelle Schritt.
  const [open, setOpen] = useState<Category | null>(null);
  const [picker, setPicker] = useState<{ category: Category; replaces?: string } | null>(null);
  const [variantId, setVariantId] = useState<string | null>(null);
  const data = useBuildData({ shops, shared, picking: picker?.category ?? null, variantId });
  const { settings, view, items, parts, buildParts, checks, prices } = data;
  const { change, notice } = useBuildUndo(settings.items);

  const filled = view === "build" && items.length > 0;
  const blank = view === "empty" || view === "pending";
  // Ist ein Build gespeichert, ist der leere Zustand vor der Hydration falsch.
  const stored = view === "pending" ? "in-data-build:hidden" : "";
  const unknown = data.ready ? settings.items.length - items.length : 0;
  const variants = variantsOf(prices, shops, settings.favorite);
  const variant = variants.find((candidate) => candidate.id === variantId) ?? variants[0]!;
  const { basket } = variant;
  const incomplete = checks.some((check) => check.id === "missing-parts");
  const price = filled ? basketPrice(basket, incomplete) : null;
  const step = open ?? "cpu";

  const nameOf = (slug: string) => {
    const part = parts.get(slug);
    return part ? partName(part) : slug;
  };

  function load(next: BuildItem[], message: string, focus = true) {
    change(next, { place: "build", message, focus });
    setOpen(null);
  }

  function replace(part: Part, outgoing: string | undefined, place: Place) {
    const next = putPart(settings.items, parts, part, outgoing);
    const removed = settings.items.find((item) => !next.some((other) => other.slug === item.slug));
    change(next, removed && { place, message: builder.replaced(nameOf(removed.slug), partName(part)), focus: true });
  }

  function applySwap(swap: SwapSuggestion, place: Place) {
    const part = parts.get(swap.to);
    if (part) replace(part, swap.from, place);
  }

  function show(category: Category) {
    setOpen(category);
    focusLater(`slot-${category}`);
  }

  function toggleGuided() {
    if (!guided) setOpen(CATEGORIES.find((category) => !data.filledCategories.has(category)) ?? "cpu");
    setGuided(!guided);
  }

  const rows = (
    <PartList
      basket={filled ? basket : null}
      parts={parts}
      shops={shops}
      checks={checks}
      problems={data.problems}
      fixes={data.fixes}
      guided={guided}
      open={open}
      notice={notice}
      missingNote={(slug) =>
        data.missingNote(slug, variant.shopId && (shops.find((shop) => shop.id === variant.shopId)?.name ?? ""))
      }
      onToggle={(category) => setOpen(!guided && open === category ? null : category)}
      onShow={show}
      onPick={(category, replaces) => setPicker({ category, replaces })}
      onAlternative={(category) =>
        setPicker({ category, replaces: items.find((item) => buildParts.get(item.slug)?.category === category)?.slug })
      }
      onApply={applySwap}
      onRemove={(category, slug) =>
        change(removePart(settings.items, slug), {
          place: category,
          message: builder.removed(nameOf(slug)),
          focus: true,
        })
      }
      onQuantity={(slug, quantity) => change(setQuantity(settings.items, slug, quantity))}
    />
  );

  return (
    <div suppressHydrationWarning>
      {/* Markiert vor der Hydration, ob ein Build gespeichert ist. */}
      {!data.hydrated && <script dangerouslySetInnerHTML={{ __html: MARK_STORED_BUILD }} />}
      <h1 className="text-2xl leading-tight font-medium sm:text-3xl lg:text-4xl">{builder.title}</h1>
      {blank && <p className={`mt-1 text-ink-2 ${stored}`}>{builder.intro}</p>}

      <div className="mt-4 grid gap-8 lg:mt-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <div className="min-w-0 space-y-4 lg:col-start-1 lg:row-start-1">
          {shared && (
            <SharedNotice
              key={encodeBuild(shared)}
              shared={shared}
              sharedVertical={sharedVertical}
              parts={buildParts}
              ready={data.ready}
              onLoad={(next, focus) => load(next, builder.sharedLoaded, focus)}
            />
          )}
          {notice("build")}
          {unknown > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-fair">{builder.unknownParts(unknown)}</p>
              <button
                type="button"
                className="btn"
                onClick={() => change(items, { place: "build", message: builder.removedUnknown, focus: true })}
              >
                {builder.removeUnknown}
              </button>
            </div>
          )}
          {blank && (
            <div className={`space-y-8 pb-4 ${stored}`}>
              <SavedBuilds current={[]} onLoad={(saved) => load(saved.items, builder.loaded(saved.name))} />
              <StartBuilds
                builds={starters}
                shops={shops}
                budgetRappen={settings.budgetRappen}
                onLoad={(starter) => load(starter.items, builder.loaded(starter.name))}
              />
            </div>
          )}

          <section aria-labelledby="parts-title">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="parts-title" tabIndex={-1} className="scroll-mt-4 text-lg font-medium">
                {view === "pending" ? (
                  <>
                    <span className="in-data-build:hidden">{builder.ownHeading}</span>
                    <span className="hidden in-data-build:inline">{builder.partsHeading}</span>
                  </>
                ) : view === "empty" ? (
                  builder.ownHeading
                ) : (
                  builder.partsHeading
                )}
              </h2>
              <div className="ml-auto flex gap-2">
                {filled && (
                  <Link href="/3d" className="btn">
                    {viewerTexts.title}
                  </Link>
                )}
                <button
                  type="button"
                  aria-pressed={guided}
                  className="btn aria-pressed:border-accent aria-pressed:bg-raised"
                  onClick={toggleGuided}
                >
                  {builder.guided}
                </button>
              </div>
            </div>
            {guided && (
              <p className="mt-2 text-sm text-ink-3">{builder.step(CATEGORIES.indexOf(step) + 1, CATEGORIES.length)}</p>
            )}
            <div className="mt-2">
              {view === "loading" ? (
                <>
                  <p role="status" className="sr-only">
                    {catalogTexts.loading}
                  </p>
                  <PartsSkeleton />
                </>
              ) : view === "failed" ? (
                <div role="alert" className="space-y-3 rounded-panel border border-line bg-surface p-4">
                  <p className="text-sm">{catalogTexts.loadFailed}</p>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => {
                      data.build.retry();
                      focusLater("parts-title");
                    }}
                  >
                    {catalogTexts.retry}
                  </button>
                </div>
              ) : view === "pending" ? (
                <>
                  <div className="in-data-build:hidden">{rows}</div>
                  <div className="hidden in-data-build:block">
                    <PartsSkeleton />
                  </div>
                </>
              ) : (
                rows
              )}
            </div>
            {view === "build" && (
              <div className="flex justify-end border-t border-line pt-2">
                <button type="button" className="btn" onClick={() => load([], builder.cleared)}>
                  {builder.clear}
                </button>
              </div>
            )}
          </section>
        </div>

        <Summary
          basket={filled ? basket : null}
          variantLabel={variant.label}
          mix={variant.id === "mix" ? null : prices.cheapestMix}
          checks={filled ? checks : []}
          view={view}
          actions={
            filled && (
              <ShareExport
                key={encodeBuild(items, settings.gpuVertical)}
                items={items}
                gpuVertical={settings.gpuVertical && data.filledCategories.has("gpu")}
                basket={basket}
                shops={shops}
                parts={buildParts}
                incomplete={incomplete}
                incompatible={checks.some((check) => check.status === "incompatible")}
              />
            )
          }
          className="lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:[@media(min-height:44rem)]:sticky lg:[@media(min-height:44rem)]:top-4"
        />

        {filled && (
          <div className="min-w-0 space-y-8 lg:col-start-1 lg:row-start-2">
            <CompatPanel checks={checks} parts={data.chosenParts} problems={data.problems} onShow={show} />
            {(data.cheaper.length > 0 || data.compared.failed || notice("swaps")) && (
              <CheaperSwaps
                swaps={data.cheaper}
                parts={parts}
                notice={notice("swaps")}
                failed={data.compared.failed}
                onRetry={data.compared.retry}
                onApply={(swap) => applySwap(swap, "swaps")}
              />
            )}
            <div className="space-y-4">
              <VariantList
                variants={variants}
                selected={variant.id}
                mix={prices.cheapestMix}
                parts={buildParts}
                shops={shops}
                incomplete={incomplete}
                onSelect={setVariantId}
              />
              <FavoriteForm shops={shops} />
            </div>
            <OrderList basket={basket} shops={shops} parts={buildParts} />
            <SavedBuilds current={items} onLoad={(saved) => load(saved.items, builder.loaded(saved.name))} />
          </div>
        )}
      </div>

      {filled && (
        <div
          data-bottom-bar
          className="sticky bottom-0 z-10 -mx-4 mt-6 flex items-center justify-between gap-3 border-t border-line-strong bg-raised px-4 pt-2 pb-[max(8px,env(safe-area-inset-bottom))] sm:-mx-6 sm:px-6 lg:hidden"
        >
          <div className="min-w-0">
            {/* Auf schmalen Handys rutscht die Einschränkung unter den Betrag statt unter den Knopf. */}
            <p className="flex flex-wrap items-baseline gap-x-2 text-lg font-medium">
              <span className="whitespace-nowrap max-[374px]:text-base">
                {price ? formatChf(price.rappen) : builder.noAmount}
              </span>
              {price && (price.partial || !price.withShipping) && (
                <span className="text-xs font-normal text-fair">{priceLabel(price)}</span>
              )}
            </p>
            <OverallStatus checks={checks} className="text-xs" />
          </div>
          <a href="#zusammenfassung" className="btn shrink-0 px-3!">
            {builder.summaryHeading}
          </a>
        </div>
      )}

      {picker && (
        <Picker
          category={picker.category}
          replaces={picker.replaces}
          entries={
            data.ready && !data.picked.loading && !data.picked.failed
              ? data.entries.filter(({ part }) => part.category === picker.category)
              : null
          }
          failed={data.build.failed || data.picked.failed}
          onRetry={() => {
            data.build.retry();
            data.picked.retry();
          }}
          items={items}
          parts={parts}
          shops={shops}
          onSelect={(part) => {
            replace(part, picker.replaces, picker.category);
            setOpen(picker.category);
          }}
          onClose={() => {
            setPicker(null);
            // Der Auslöser verschwindet oder ist auf dem Desktop versteckt, wenn ein leerer Platz gefüllt wurde.
            requestAnimationFrame(() => {
              const active = document.activeElement;
              if (!(active instanceof HTMLElement) || active.offsetParent === null) {
                document.getElementById(`slot-${picker.category}`)?.focus();
              }
            });
          }}
        />
      )}
    </div>
  );
}
