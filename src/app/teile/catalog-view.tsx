"use client";

import { SlidersHorizontal, X } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { ActionBar } from "@/components/part/action-bar";
import { AddToBuild } from "@/components/part/add-to-build";
import { fitChecks } from "@/components/part/build-fit";
import { CompareToggle } from "@/components/part/compare-toggle";
import { FilterFields } from "@/components/part/filter-fields";
import { BestPrice, PriceRating } from "@/components/part/price";
import { useSettings } from "@/components/settings";
import { bestOffer } from "@/components/shared/offers";
import { keySpecs, partName } from "@/components/shared/specs";
import { RowChecks } from "@/components/shared/status";
import { useCatalog } from "@/components/use-catalog";
import {
  catalogQuery,
  NO_FILTERS,
  readCatalogState,
  SORT_KEYS,
  type CatalogState,
  type Facets,
  type Listing,
  type SortKey,
} from "@/domain/catalog";
import { CATEGORIES, type BuildItem, type Category, type ListedOffer, type Part, type Shop } from "@/domain/types";
import { common } from "@/i18n/de";
import { catalog as t } from "@/i18n/de/catalog";

const hrefFor = (state: CatalogState, page = 1) => {
  const search = new URLSearchParams(catalogQuery(state));
  if (page > 1) search.set("seite", String(page));
  return search.size > 0 ? `/teile?${search}` : "/teile";
};

/**
 * Suche, Kategorie, Filter und Sortierung stehen in der Adresse, damit Links und «Zurück» funktionieren.
 * Beim Tippen wird die Adresse verzögert nachgeführt, dann sucht der Server.
 */
function useCatalogState() {
  const params = useSearchParams();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  // Die Seitenzahl gehört nicht zur Suche: Jede Änderung beginnt wieder auf der ersten Seite.
  const search = new URLSearchParams(params);
  search.delete("seite");
  const urlSearch = search.toString();
  const [state, setState] = useState(() => readCatalogState(params));
  const [seen, setSeen] = useState(urlSearch);
  const [written, setWritten] = useState(urlSearch);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Neue Adresse von aussen (Kategorie, Link, Zurück): Zustand daraus lesen.
  if (urlSearch !== seen) {
    setSeen(urlSearch);
    if (urlSearch !== written) {
      setState(readCatalogState(params));
      setWritten(urlSearch);
    }
  }

  const cancel = () => clearTimeout(timer.current);

  useEffect(() => {
    window.addEventListener("popstate", cancel);
    return () => window.removeEventListener("popstate", cancel);
  }, []);

  function update(change: Partial<CatalogState>) {
    const next = { ...state, ...change };
    setState(next);
    cancel();
    timer.current = setTimeout(() => {
      // Wer inzwischen woanders ist, behält diese Adresse.
      if (window.location.pathname !== "/teile") return;
      setWritten(catalogQuery(next));
      startTransition(() => router.replace(hrefFor(next), { scroll: false }));
    }, 250);
  }

  return { state, update, cancel, pending };
}

interface RowProps {
  row: Listing;
  parts: Map<string, Part>;
  items: BuildItem[];
  shops: Shop[];
}

function PartRow({ row: { part, offer }, parts, items, shops }: RowProps) {
  const problems = items.length > 0 ? fitChecks(items, parts, part).problems : [];
  return (
    // Ab Tabletbreite stehen Preis und Knöpfe rechts untereinander.
    <li className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-2 py-4">
      {/* Ohne Vorabladen, sonst holt die Liste jede Teilseite, die in Sicht kommt. */}
      <Link href={`/teil/${part.slug}`} prefetch={false} className="group min-w-0">
        <h2 className="font-medium group-hover:underline">{partName(part)}</h2>
        <p className="text-sm text-ink-3">{keySpecs(part)}</p>
      </Link>
      <div className="max-w-40 justify-self-end text-right">
        <BestPrice offer={offer} shops={shops} />
      </div>
      <div className="col-span-2 sm:col-span-1 sm:self-center">{offer && <PriceRating offer={offer} />}</div>
      <div className="col-span-2 flex flex-wrap items-start justify-end gap-2 sm:col-span-1">
        <CompareToggle part={part} parts={parts} />
        <AddToBuild part={part} parts={parts} />
      </div>
      {problems.length > 0 && (
        <div className="col-span-2 space-y-2">
          {/* Nur die Meldung, sonst wiederholt jede Zeile denselben Lösungsweg. Er steht auf der Teilseite. */}
          <RowChecks problems={problems} />
        </div>
      )}
    </li>
  );
}

function PageLink({ href, label, onClick }: { href: string | null; label: string; onClick: () => void }) {
  return href ? (
    <Link href={href} prefetch={false} onClick={onClick} className="btn">
      {label}
    </Link>
  ) : (
    <span aria-disabled className="btn opacity-40">
      {label}
    </span>
  );
}

interface Props {
  /** Die Teile dieser Seite, Suche, Filter und Sortierung schon angewandt. */
  rows: { part: Part; offers: ListedOffer[] }[];
  total: number;
  page: number;
  pages: number;
  facets: Facets;
  /** Treffer in anderen Kategorien, wenn die gewählte nichts hat. */
  elsewhere: number;
  shops: Shop[];
}

export function CatalogView({ rows, total, page, pages, facets, elsewhere, shops }: Props) {
  const { state, update, cancel, pending } = useCatalogState();
  const { items, compare } = useSettings();
  const filterId = useId();
  const results = useRef<HTMLElement>(null);
  const chips = useRef<HTMLUListElement>(null);
  const { query, category, filters, sort } = state;

  // Auf dem Handy läge die gewählte Kategorie sonst ausserhalb der Zeile. Nur waagrecht, «Zurück» behält die Höhe.
  useEffect(() => {
    const list = chips.current;
    const active = list?.querySelector("[aria-current]");
    if (!list || !active) return;
    const [frame, box] = [list.getBoundingClientRect(), active.getBoundingClientRect()];
    list.scrollLeft += box.left - frame.left - (frame.width - box.width) / 2;
  }, [category]);

  // Teile aus Build und Vergleich stehen meist nicht auf dieser Seite.
  const known = useCatalog({ slugs: [...new Set([...items.map((item) => item.slug), ...compare])] });
  const parts = new Map([...known.entries.map(({ part }) => [part.slug, part] as const), ...rows.map(({ part }) => [part.slug, part] as const)]);
  const visible: Listing[] = rows.map(({ part, offers }) => ({ part, offer: bestOffer(offers) }));
  const activeFilters = Object.values(filters).filter((value) => value !== null).length;
  const title = category ? t.categoryPlurals[category] : t.title;

  // Beim Wechsel der Kategorie fallen Filter weg, die nur zur alten passen.
  const categoryHref = (next: Category | null) =>
    hrefFor({
      ...state,
      category: next,
      filters: { ...filters, manufacturer: null, socket: null, capacityGb: null, minWattage: null },
    });

  return (
    <>
      <h1 className="text-[28px] leading-tight font-medium">{title}</h1>
      <p className="mt-1 text-sm text-ink-2">{t.intro}</p>
      <nav aria-label={t.categoriesLabel} className="mt-4">
        {/* Auf dem Handy eine Zeile zum Wischen statt vier Zeilen. */}
        <ul ref={chips} className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
          {[null, ...CATEGORIES].map((option) => (
            <li key={option ?? "all"} className="shrink-0">
              {/* Ohne Vorabladen: In der Adresse stehen Suche und Filter, sie gehen erst beim Antippen an den Server. */}
              <Link
                href={categoryHref(option)}
                prefetch={false}
                scroll={false}
                onClick={cancel}
                aria-current={option === category ? "page" : undefined}
                className="btn px-3! aria-[current=page]:border-accent aria-[current=page]:bg-raised"
              >
                {option ? t.categoryPlurals[option] : t.allCategories}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-6 grid gap-8 lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start">
        <div
          id={filterId}
          popover="auto"
          role="group"
          aria-labelledby={`${filterId}-title`}
          className="fixed inset-x-0 top-auto bottom-0 m-0 max-h-[85dvh] w-full max-w-none overflow-y-auto rounded-t-panel border border-line-strong bg-surface p-4 text-ink backdrop:bg-black/60 lg:static lg:block lg:max-h-none lg:w-auto lg:overflow-visible lg:border-0 lg:bg-transparent lg:p-0"
        >
          <div className="mb-3 flex items-center justify-between gap-4">
            <h2 id={`${filterId}-title`} className="text-lg font-medium">
              {t.filters}
            </h2>
            <button
              type="button"
              popoverTarget={filterId}
              popoverTargetAction="hide"
              className="btn w-11 shrink-0 px-0! lg:hidden"
              aria-label={common.close}
            >
              <X aria-hidden size={18} strokeWidth={1.5} />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
            <FilterFields category={category} facets={facets} filters={filters} onChange={(next) => update({ filters: next })} />
          </div>
          <div className="mt-4 flex flex-col gap-2">
            <button type="button" className="btn" onClick={() => update({ filters: NO_FILTERS })}>
              {t.resetFilters}
            </button>
            <button type="button" popoverTarget={filterId} popoverTargetAction="hide" className="btn btn-primary lg:hidden">
              {t.showResults(total)}
            </button>
          </div>
        </div>

        <section ref={results} tabIndex={-1} aria-label={t.resultsLabel} className="min-w-0">
          <form
            role="search"
            onSubmit={(event) => {
              event.preventDefault();
              // Auf dem Handy die Tastatur schliessen, gefiltert wird schon beim Tippen.
              (document.activeElement as HTMLElement | null)?.blur();
            }}
          >
            <label className="block text-sm text-ink-2">
              {t.search}
              <input
                type="search"
                className="field mt-1"
                value={query}
                placeholder={t.searchPlaceholder}
                maxLength={100}
                onChange={(event) => update({ query: event.target.value })}
              />
            </label>
          </form>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            <button type="button" popoverTarget={filterId} className="btn lg:hidden">
              <SlidersHorizontal aria-hidden size={16} strokeWidth={1.5} />
              {activeFilters > 0 ? t.activeFilters(activeFilters) : t.filters}
            </button>
            {/* Auf dem Handy unter Filter und Sortierung, sonst bricht die Zeile um. */}
            <p role="status" className="order-1 w-full text-sm text-ink-2 sm:order-none sm:w-auto">
              {t.results(total)}
            </p>
            <label className="ml-auto flex items-center gap-2 text-sm text-ink-2">
              <span className="sr-only sm:not-sr-only">{t.sort}</span>
              <select className="field w-auto!" value={sort} onChange={(event) => update({ sort: event.target.value as SortKey })}>
                {SORT_KEYS.map((key) => (
                  <option key={key} value={key}>
                    {t.sortOptions[key]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {total > 0 ? (
            <>
              <ul className={`mt-2 divide-y divide-line border-t border-line ${pending ? "opacity-60" : ""}`} aria-busy={pending}>
                {visible.map((row) => (
                  <PartRow key={row.part.slug} row={row} parts={parts} items={known.loading ? [] : items} shops={shops} />
                ))}
              </ul>
              {pages > 1 && (
                <nav aria-label={t.pagesLabel} className="flex items-center justify-between gap-4 border-t border-line pt-4">
                  <PageLink href={page > 1 ? hrefFor(state, page - 1) : null} onClick={cancel} label={t.previous} />
                  <p className="text-sm text-ink-2">{t.pageOf(page, pages)}</p>
                  <PageLink href={page < pages ? hrefFor(state, page + 1) : null} onClick={cancel} label={t.next} />
                </nav>
              )}
            </>
          ) : (
            <div className="mt-2 space-y-3 border-t border-line pt-4 text-sm text-ink-2">
              <p>{query || activeFilters > 0 ? t.noResults : t.noParts}</p>
              {(query || activeFilters > 0) && (
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    update({ query: "", filters: NO_FILTERS });
                    // Der Knopf verschwindet, der Fokus geht zu den Ergebnissen.
                    results.current?.focus();
                  }}
                >
                  {t.resetFilters}
                </button>
              )}
              {elsewhere > 0 && (
                <p>
                  <Link
                    href={hrefFor({ ...state, category: null, filters: NO_FILTERS })}
                    prefetch={false}
                    onClick={cancel}
                    className="link"
                  >
                    {t.elsewhere(elsewhere)}
                  </Link>
                </p>
              )}
            </div>
          )}
        </section>
      </div>
      <ActionBar />
    </>
  );
}
