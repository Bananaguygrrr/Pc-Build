"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { bestOffer } from "@/components/shared/offers";
import { RatingLabel } from "@/components/shared/rating";
import { keySpecs, partName } from "@/components/shared/specs";
import { CheckMessage } from "@/components/shared/status";
import { checkCompatibility } from "@/domain/compatibility";
import type { BuildItem, CatalogEntry, Category, Part, Shop } from "@/domain/types";
import { categoryNames, common } from "@/i18n/de";
import { builder } from "@/i18n/de/builder";
import { catalog as catalogTexts } from "@/i18n/de/catalog";
import { formatChf } from "@/i18n/format";
import { putPart, withParts } from "./items";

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
  const [manufacturer, setManufacturer] = useState("");
  const [compatibleOnly, setCompatibleOnly] = useState(false);

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  const candidates = (entries ?? [])
    .map((entry) => {
      const simulated = putPart(items, parts, entry.part, replaces);
      const problem = checkCompatibility(withParts(simulated, parts)).find(
        (result) =>
          result.categories.includes(category) && ["incompatible", "warning", "unknown"].includes(result.status),
      );
      return { entry, problem, offer: bestOffer(entry.offers) };
    })
    .sort(
      (a, b) =>
        Number(a.problem?.status === "incompatible") - Number(b.problem?.status === "incompatible") ||
        (a.offer?.totalRappen ?? Infinity) - (b.offer?.totalRappen ?? Infinity),
    );

  const needle = query.trim().toLowerCase();
  const visible = candidates.filter(
    ({ entry: { part }, problem }) =>
      (!needle || partName(part).toLowerCase().includes(needle)) &&
      (!manufacturer || part.manufacturer === manufacturer) &&
      (!compatibleOnly || problem?.status !== "incompatible"),
  );
  const manufacturers = [...new Set((entries ?? []).map(({ part }) => part.manufacturer))].sort();
  const title = builder.pickerTitle(categoryNames[category]);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="picker-title"
      onClose={onClose}
      className="inset-x-0 top-auto bottom-0 mx-auto my-0 h-[90dvh] max-h-none w-full max-w-none flex-col overflow-hidden rounded-t-panel border border-line-strong bg-surface p-0 text-ink backdrop:bg-bg/80 open:flex lg:inset-0 lg:m-auto lg:h-[80vh] lg:max-w-2xl lg:rounded-panel"
    >
      <div className="space-y-3 border-b border-line p-4">
        <div className="flex items-center justify-between gap-4">
          <h2 id="picker-title" className="text-lg font-medium">
            {title}
          </h2>
          <button type="button" className="btn w-11 px-0!" aria-label={common.close} onClick={() => dialog.current?.close()}>
            <X aria-hidden size={18} strokeWidth={1.5} />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label className="text-sm text-ink-2">
            {builder.search}
            <input type="search" className="field mt-1" value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
          <label className="text-sm text-ink-2">
            {builder.manufacturer}
            <select className="field mt-1" value={manufacturer} onChange={(event) => setManufacturer(event.target.value)}>
              <option value="">{builder.allManufacturers}</option>
              {manufacturers.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="flex items-center justify-between gap-4">
          <label className="flex min-h-11 items-center gap-3 text-sm">
            <input
              type="checkbox"
              className="size-5 accent-accent"
              checked={compatibleOnly}
              onChange={(event) => setCompatibleOnly(event.target.checked)}
            />
            {builder.compatibleOnly}
          </label>
          <p role="status" className="text-sm text-ink-3">
            {builder.results(visible.length)}
          </p>
        </div>
      </div>

      <ul className="flex-1 divide-y divide-line overflow-y-auto">
        {visible.map(({ entry: { part }, problem, offer }) => {
          const chosen = items.some((item) => item.slug === part.slug);
          return (
            <li key={part.slug} className="space-y-2 p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-medium">{partName(part)}</p>
                  <p className="text-sm text-ink-3">{keySpecs(part)}</p>
                </div>
                <div className="shrink-0 text-right">
                  {offer?.totalRappen != null ? (
                    <>
                      <p className="font-medium">{formatChf(offer.totalRappen)}</p>
                      <p className="text-sm text-ink-3">
                        {builder.at(shops.find((shop) => shop.id === offer.shopId)?.name ?? offer.shopId)}
                      </p>
                    </>
                  ) : (
                    <p className="max-w-32 text-sm text-ink-3">{builder.noOffer}</p>
                  )}
                </div>
              </div>
              {problem && <CheckMessage status={problem.status} message={problem.message} />}
              <div className="flex flex-wrap items-center gap-2">
                {offer && <RatingLabel rating={offer.rating} />}
                <Link href={`/teil/${part.slug}`} className="btn ml-auto" aria-label={`${builder.details}: ${partName(part)}`}>
                  {builder.details}
                </Link>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={chosen}
                  aria-label={`${chosen ? builder.selected : builder.select}: ${partName(part)}`}
                  onClick={() => {
                    onSelect(part);
                    dialog.current?.close();
                  }}
                >
                  {chosen ? builder.selected : builder.select}
                </button>
              </div>
            </li>
          );
        })}
        {!entries && (
          <li className="space-y-3 p-4 text-sm text-ink-2">
            <p role="status">{failed ? catalogTexts.loadFailed : catalogTexts.loading}</p>
            {failed && (
              <button type="button" className="btn" onClick={onRetry}>
                {catalogTexts.retry}
              </button>
            )}
          </li>
        )}
        {entries && visible.length === 0 && (
          <li className="space-y-3 p-4 text-sm text-ink-2">
            <p>{builder.noResults}</p>
            <button
              type="button"
              className="btn"
              onClick={() => {
                setQuery("");
                setManufacturer("");
                setCompatibleOnly(false);
              }}
            >
              {builder.resetFilters}
            </button>
          </li>
        )}
      </ul>
    </dialog>
  );
}
