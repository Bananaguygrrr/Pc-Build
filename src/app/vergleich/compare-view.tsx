"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { LocationSummary } from "@/components/location/location-summary";
import { ActionBar } from "@/components/part/action-bar";
import { AddToBuild } from "@/components/part/add-to-build";
import { fitChecks } from "@/components/part/build-fit";
import { announce } from "@/components/part/notice";
import { BestPrice } from "@/components/part/price";
import { MAX_COMPARE, updateSettings, useSettings } from "@/components/settings";
import { COUNTRY, bestOffer } from "@/components/shared/offers";
import { RatingLabel, RatingReference } from "@/components/shared/rating";
import { partName, specRows } from "@/components/shared/specs";
import { CheckMessage } from "@/components/shared/status";
import { useHydrated } from "@/components/shared/use-hydrated";
import { useCatalog } from "@/components/use-catalog";
import { compareHref, parseCompare } from "@/domain/catalog";
import { filterOffers } from "@/domain/location";
import type { Branch, Part, RatedOffer, Shop } from "@/domain/types";
import { categoryNames } from "@/i18n/de";
import { catalog, compareText as t } from "@/i18n/de/catalog";
import { part as partTexts } from "@/i18n/de/part";
import { formatDay } from "@/i18n/format";

/** Zeilen: zuerst die Kennwerte, dann die Masse, zuletzt Farbe und Beleuchtung. */
const ROW_RANK: Record<string, number> = { lengthMm: 1, widthMm: 1, heightMm: 1, color: 2, lighting: 3 };

interface Column {
  part: Part;
  offer: RatedOffer | null;
  filteredOut: boolean;
}

interface Row {
  label: string;
  cell: (column: Column, index: number) => ReactNode;
}

function verification(part: Part): string {
  if (!part.specsSource) return t.unverified;
  return part.specsCheckedOn ? t.verified(formatDay(part.specsCheckedOn)) : partTexts.verifiedUndated;
}

export function CompareView({ shops, branches }: { shops: Shop[]; branches: Branch[] }) {
  const params = useSearchParams();
  const hydrated = useHydrated();
  const { items, location, filters, compare } = useSettings();
  const heading = useRef<HTMLHeadingElement>(null);

  const value = params.get("teile");
  const link = value === null ? null : parseCompare(value, MAX_COMPARE);
  const wanted = link?.slugs ?? compare;
  const { entries, loading, failed, retry } = useCatalog({
    slugs: [...new Set([...wanted, ...items.map((item) => item.slug)])],
  });

  // Ohne Auswahl in der Adresse die gespeicherte hineinschreiben, damit sich der Link teilen lässt.
  useEffect(() => {
    if (value === null && hydrated && compare.length > 0) window.history.replaceState(null, "", compareHref(compare));
  }, [value, hydrated, compare]);

  const bySlug = new Map(entries.map((entry) => [entry.part.slug, entry]));
  const parts = new Map(entries.map(({ part }) => [part.slug, part]));
  const found = wanted.flatMap((slug) => bySlug.get(slug) ?? []);
  const category = found[0]?.part.category;
  const columns: Column[] = found
    .filter(({ part }) => part.category === category)
    .map(({ part, offers }) => {
      const offer = bestOffer(filterOffers(offers, filters, { shops, branches, location, country: COUNTRY }));
      return { part, offer, filteredOut: !offer && bestOffer(offers) !== null };
    });
  const slugs = columns.map(({ part }) => part.slug);
  const waiting = !hydrated || (loading && found.length < wanted.length);

  // Hinweise nur zu Links: Teile, die es nicht gibt, zu viele oder gemischte Kategorien.
  const notes = [
    link && (link.broken || found.length < wanted.length) && t.unknown,
    link?.tooMany && t.tooMany(MAX_COMPARE),
    columns.length < found.length && t.mixed,
  ].filter((note) => typeof note === "string");

  function show(next: string[]) {
    updateSettings(() => ({ compare: next }));
    window.history.replaceState(null, "", compareHref(next));
    heading.current?.focus();
  }

  function remove(part: Part) {
    const previous = slugs;
    show(previous.filter((slug) => slug !== part.slug));
    announce({ text: t.removed(partName(part)), undo: () => show(previous) });
  }

  const totals = columns.flatMap(({ offer }) => offer?.totalRappen ?? []);
  const cheapest = totals.length > 1 ? Math.min(...totals) : null;
  const specs = columns.map(({ part }) => specRows(part));
  const specLabels = [...new Map(specs.flat().map((row) => [row.key, row.label]))].sort(
    ([a], [b]) => (ROW_RANK[a] ?? 0) - (ROW_RANK[b] ?? 0),
  );
  const rows: Row[] = [
    {
      label: t.price,
      cell: ({ offer, filteredOut }) => (
        <>
          <BestPrice offer={offer} shops={shops} filtered={filteredOut} />
          {offer?.totalRappen != null && offer.totalRappen === cheapest && (
            <p className="mt-1 text-sm font-medium">{t.cheapest}</p>
          )}
        </>
      ),
    },
    {
      label: t.rating,
      cell: ({ offer }) =>
        offer ? (
          <>
            <RatingLabel rating={offer.rating} />
            <p>
              <RatingReference rating={offer.rating} />
            </p>
          </>
        ) : (
          partTexts.unknown
        ),
    },
    ...specLabels.map(
      ([key, label]): Row => ({
        label,
        cell: ({ part }, index) => (
          <>
            {specs[index]?.find((row) => row.key === key)?.value ?? partTexts.unknown}
            {part.specsSource && part.specsUnverified.includes(key) && (
              <span className="block text-xs text-ink-3">{t.unconfirmed}</span>
            )}
          </>
        ),
      }),
    ),
    { label: t.verification, cell: ({ part }) => verification(part) },
  ];

  const title = category && columns.length > 0 ? t.heading(catalog.categoryPlurals[category]) : t.title;

  return (
    <>
      <h1 ref={heading} tabIndex={-1} className="text-[28px] leading-tight font-medium">
        {title}
      </h1>

      {waiting ? (
        // So hoch wie das Fenster, damit beim Eintreffen der Teile nichts Sichtbares verrutscht.
        <p role="status" className="mt-4 min-h-screen text-sm text-ink-2">
          {catalog.loading}
        </p>
      ) : failed && found.length < wanted.length ? (
        <div className="mt-4 space-y-3">
          <p role="alert" className="text-sm text-ink-2">
            {catalog.loadFailed}
          </p>
          <button
            type="button"
            className="btn"
            onClick={() => {
              retry();
              heading.current?.focus();
            }}
          >
            {catalog.retry}
          </button>
        </div>
      ) : columns.length === 0 || !category ? (
        <div className="mt-4 flex max-w-md flex-col items-start gap-4">
          <p className="text-ink-2">{value !== null && (link?.broken || wanted.length > 0) ? t.invalid : t.empty}</p>
          <Link href="/teile" className="btn btn-primary">
            {t.browse}
          </Link>
        </div>
      ) : (
        <>
          {notes.map((note) => (
            <p key={note} className="mt-2 text-sm text-fair">
              {note}
            </p>
          ))}
          <div className="mt-2">
            <LocationSummary />
          </div>

          <table className="mt-4 w-full table-fixed border-collapse text-sm">
            <caption className="sr-only">{t.caption(columns.map(({ part }) => partName(part)).join(", "))}</caption>
            <thead>
              <tr>
                {columns.map(({ part }) => (
                  <th key={part.slug} scope="col" className="px-1 pb-2 text-left align-top break-words hyphens-auto sm:px-3">
                    <Link href={`/teil/${part.slug}`} className="block min-h-11 text-base font-medium hover:underline">
                      {partName(part)}
                    </Link>
                  </th>
                ))}
              </tr>
              {/* Eigene Zeile: die Knöpfe stehen auf einer Höhe und gehören nicht zur Spaltenüberschrift. */}
              <tr>
                {columns.map(({ part }) => (
                  <td key={part.slug} className="px-1 pb-3 sm:px-3">
                    <button
                      type="button"
                      className="btn w-11 px-0!"
                      aria-label={t.remove(partName(part))}
                      onClick={() => remove(part)}
                    >
                      <X aria-hidden size={16} strokeWidth={1.5} />
                    </button>
                  </td>
                ))}
              </tr>
            </thead>
            {rows.map((row) => (
              <tbody key={row.label} className="border-t border-line">
                <tr>
                  <th scope="rowgroup" colSpan={columns.length} className="px-1 pt-3 text-left text-xs font-normal text-ink-3 sm:px-3">
                    {row.label}
                  </th>
                </tr>
                <tr>
                  {columns.map((column, index) => (
                    <td key={column.part.slug} className="px-1 pt-1 pb-3 align-top break-words hyphens-auto sm:px-3">
                      {row.cell(column, index)}
                    </td>
                  ))}
                </tr>
              </tbody>
            ))}
          </table>

          {columns.length === 1 && <p className="mt-4 text-sm text-ink-2">{t.onlyOne}</p>}
          {columns.length < MAX_COMPARE && (
            <Link
              href={`/teile?kategorie=${category}`}
              className="btn mt-4"
              onClick={() => updateSettings(() => ({ compare: slugs }))}
            >
              {t.add(categoryNames[category])}
            </Link>
          )}

          <section aria-labelledby="fit-title" className="mt-10">
            <h2 id="fit-title" className="text-lg font-medium">
              {items.length > 0 ? t.fit : t.build}
            </h2>
            <ul className="mt-2 divide-y divide-line border-t border-line">
              {columns.map(({ part }) => {
                const { problems, fits } = fitChecks(items, parts, part);
                return (
                  <li key={part.slug} className="space-y-2 py-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h3 className="font-medium">{partName(part)}</h3>
                      <AddToBuild part={part} parts={parts} ready={!loading && !failed} />
                    </div>
                    {items.length > 0 &&
                      problems.map((check) => (
                        <CheckMessage key={check.id} status={check.status} message={check.message} fix={check.fix} />
                      ))}
                    {items.length > 0 && fits && <CheckMessage status="compatible" message={partTexts.fitsBuild} />}
                  </li>
                );
              })}
            </ul>
          </section>
        </>
      )}
      <ActionBar selection={false} />
    </>
  );
}
