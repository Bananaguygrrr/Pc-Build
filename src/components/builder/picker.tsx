"use client";

import { Check, SlidersHorizontal, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { fitChecks } from "@/components/part/build-fit";
import { CompareToggle } from "@/components/part/compare-toggle";
import { FilterFields } from "@/components/part/filter-fields";
import { announce, useNotice } from "@/components/part/notice";
import { BestPrice, PriceRating } from "@/components/part/price";
import { useSettings } from "@/components/settings";
import { bestOffer } from "@/components/shared/offers";
import { keySpecs, partName } from "@/components/shared/specs";
import { CheckMessage } from "@/components/shared/status";
import {
  compareHref,
  facetsOf,
  filterListings,
  NO_FILTERS,
  SORT_KEYS,
  sortListings,
  type SortKey,
} from "@/domain/catalog";
import type { BuildItem, CatalogEntry, Category, Part, Shop } from "@/domain/types";
import { categoryNames, common } from "@/i18n/de";
import { catalog as t } from "@/i18n/de/catalog";

interface Props {
  category: Category;
  replaces?: string;
  /** Teile der Kategorie mit bereits gefilterten Angeboten, `null` solange sie laden. */
  entries: CatalogEntry[] | null;
  failed: boolean;
  onRetry: () => void;
  items: BuildItem[];
  parts: Map<string, Part>;
  shops: Shop[];
  onSelect: (part: Part) => void;
  onClose: () => void;
}

/** Teileauswahl: auf dem Handy als Bottom Sheet, sonst als Dialog. */
export function Picker({ category, replaces, entries, failed, onRetry, items, parts, shops, onSelect, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState(NO_FILTERS);
  const [sort, setSort] = useState<SortKey>("price");
  const [compatibleOnly, setCompatibleOnly] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const notice = useNotice();
  const { compare, location, filters: offerFilters } = useSettings();
  const filtersId = useId();
  const filterToggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
    return () => announce(null);
  }, []);

  const rows = (entries ?? []).map(({ part, offers }) => {
    const { problems } = fitChecks(items, parts, part, replaces);
    return { part, offer: bestOffer(offers), problems, incompatible: problems.some((p) => p.status === "incompatible") };
  });
  // Unpassende Teile stehen unabhängig von der Sortierung am Ende.
  const visible = sortListings(filterListings(rows, query, filters), sort)
    .filter((row) => !compatibleOnly || !row.incompatible)
    .toSorted((a, b) => Number(a.incompatible) - Number(b.incompatible));
  const facets = facetsOf(category, rows.map(({ part }) => part));
  const activeFilters = Object.values(filters).filter((value) => value !== null).length;
  const categoryParts = new Map((entries ?? []).map(({ part }) => [part.slug, part]));
  const compared = compare.filter((slug) => categoryParts.has(slug));
  const offersFiltered = offerFilters.deliveryOnly || (offerFilters.pickupWithinKm !== null && location !== null);

  function reset() {
    setQuery("");
    setFilters(NO_FILTERS);
    setCompatibleOnly(false);
    // Der Knopf verschwindet, der Fokus soll im Dialog bleiben.
    filterToggle.current?.focus();
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="picker-title"
      onClose={onClose}
      className="inset-x-0 top-auto bottom-0 mx-auto my-0 h-[90dvh] max-h-none w-full max-w-none flex-col overflow-hidden rounded-t-panel border border-line-strong bg-surface p-0 text-ink backdrop:bg-bg/80 open:flex lg:inset-0 lg:m-auto lg:h-[80vh] lg:max-w-2xl lg:rounded-panel"
    >
      <div className="flex items-center justify-between gap-4 border-b border-line px-4 py-2">
        <h2 id="picker-title" className="text-lg font-medium">
          {t.pickerTitle(categoryNames[category])}
        </h2>
        <button type="button" className="btn w-11 shrink-0 px-0!" aria-label={common.close} onClick={() => dialog.current?.close()}>
          <X aria-hidden size={18} strokeWidth={1.5} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="space-y-3 border-b border-line p-4">
          <label className="block text-sm text-ink-2">
            {t.search}
            <input
              type="search"
              className="field mt-1"
              value={query}
              placeholder={t.searchPlaceholder}
              maxLength={100}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <button
              ref={filterToggle}
              type="button"
              className="btn"
              aria-expanded={filtersOpen}
              aria-controls={filtersId}
              onClick={() => setFiltersOpen(!filtersOpen)}
            >
              <SlidersHorizontal aria-hidden size={16} strokeWidth={1.5} />
              {activeFilters > 0 ? t.activeFilters(activeFilters) : t.filters}
            </button>
            <label className="ml-auto">
              <span className="sr-only">{t.sort}</span>
              <select className="field w-auto!" value={sort} onChange={(event) => setSort(event.target.value as SortKey)}>
                {SORT_KEYS.map((key) => (
                  <option key={key} value={key}>
                    {t.sortOptions[key]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div id={filtersId} hidden={!filtersOpen}>
            <div className="grid grid-cols-2 gap-3">
              <FilterFields category={category} facets={facets} filters={filters} onChange={setFilters} />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-4">
            <label className="flex min-h-11 items-center gap-3 text-sm">
              <input
                type="checkbox"
                className="size-5 accent-accent"
                checked={compatibleOnly}
                onChange={(event) => setCompatibleOnly(event.target.checked)}
              />
              {t.compatibleOnly}
            </label>
            <p role="status" className="text-sm text-ink-3">
              {entries && t.results(visible.length)}
            </p>
          </div>
        </div>

        <ul className="divide-y divide-line">
          {visible.map(({ part, offer, problems, incompatible }) => {
            const chosen = items.some((item) => item.slug === part.slug);
            const name = partName(part);
            return (
              <li key={part.slug} className={`space-y-2 p-4 ${chosen ? "bg-raised" : ""}`}>
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h3 className="font-medium">{name}</h3>
                    <p className="text-sm text-ink-3">{keySpecs(part)}</p>
                  </div>
                  <div className="max-w-40 shrink-0 text-right">
                    <BestPrice offer={offer} shops={shops} filtered={offersFiltered} />
                  </div>
                </div>
                {offer && <PriceRating offer={offer} />}
                {problems.map((check) => (
                  <CheckMessage key={check.id} status={check.status} message={check.message} fix={check.fix} />
                ))}
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/teil/${part.slug}`} className="btn px-3!" aria-label={`${t.details}: ${name}`}>
                    {t.details}
                  </Link>
                  <CompareToggle part={part} parts={categoryParts} />
                  {chosen ? (
                    <p className="ml-auto flex min-h-11 items-center gap-2 px-1 text-sm font-medium">
                      <Check aria-hidden size={16} strokeWidth={1.5} />
                      {t.selected}
                    </p>
                  ) : (
                    <button
                      type="button"
                      className="btn ml-auto"
                      aria-label={`${incompatible ? t.selectAnyway : t.select}: ${name}`}
                      onClick={() => {
                        onSelect(part);
                        dialog.current?.close();
                      }}
                    >
                      {incompatible ? t.selectAnyway : t.select}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>

        {!entries && (
          <div className="space-y-3 p-4 text-sm text-ink-2">
            <p role={failed ? "alert" : "status"}>{failed ? t.loadFailed : t.loading}</p>
            {failed && (
              <button
                type="button"
                className="btn"
                onClick={() => {
                  onRetry();
                  // Der Knopf verschwindet, der Fokus soll im Dialog bleiben.
                  filterToggle.current?.focus();
                }}
              >
                {t.retry}
              </button>
            )}
          </div>
        )}
        {entries && visible.length === 0 && (
          <div className="space-y-3 p-4 text-sm text-ink-2">
            <p>{entries.length === 0 ? t.noParts : t.noResults}</p>
            {entries.length > 0 && (
              <button type="button" className="btn" onClick={reset}>
                {t.resetFilters}
              </button>
            )}
          </div>
        )}
      </div>

      <div className={`flex items-center gap-3 px-4 ${notice || compared.length > 0 ? "border-t border-line-strong bg-raised py-2" : ""}`}>
        <p role="status" className="mr-auto text-sm">
          {notice?.text}
        </p>
        {compared.length > 0 && (
          <Link href={compareHref(compared)} className="btn btn-primary">
            {t.compareCount(compared.length)}
          </Link>
        )}
      </div>
    </dialog>
  );
}
