"use client";

import Link from "next/link";
import { useRef } from "react";
import { useSettings } from "@/components/settings";
import { COUNTRY, bestOffer, shopName } from "@/components/shared/offers";
import { CheckMessage } from "@/components/shared/status";
import { useHydrated } from "@/components/shared/use-hydrated";
import { useCatalog } from "@/components/use-catalog";
import { filterOffers } from "@/domain/location";
import type { Branch, CatalogEntry, Part, Shop } from "@/domain/types";
import { catalog } from "@/i18n/de/catalog";
import { part as t } from "@/i18n/de/part";
import { formatChf } from "@/i18n/format";
import { AddToBuild } from "./add-to-build";
import { fitChecks } from "./build-fit";
import { CompareToggle } from "./compare-toggle";
import { PriceRating } from "./price";

interface Props {
  entry: CatalogEntry;
  shops: Shop[];
  branches: Branch[];
}

/** Bester Preis, Preisampel und die Aktionen oben auf der Teilseite. */
export function PartSummary({ entry, shops, branches }: Props) {
  const { items, compare, location, filters } = useSettings();
  const hydrated = useHydrated();
  const { entries, loading, failed, retry } = useCatalog({
    slugs: [...new Set([...items.map((item) => item.slug), ...compare])],
  });
  const summary = useRef<HTMLDivElement>(null);
  const { part } = entry;
  const parts = new Map<string, Part>([...entries.map((other) => [other.part.slug, other.part] as const), [part.slug, part]]);
  // Erst mit den gespeicherten Teilen ist klar, was ersetzt wird und ob es passt.
  const ready = hydrated && !loading && !failed;
  const offer = bestOffer(filterOffers(entry.offers, filters, { shops, branches, location, country: COUNTRY }));
  const { problems, fits } = fitChecks(items, parts, part);

  return (
    <div ref={summary} tabIndex={-1} className="mt-4 space-y-3">
      {offer?.totalRappen != null ? (
        <div className="space-y-1">
          <p className="text-ink-2">
            {t.from} <span className="text-2xl font-medium text-ink">{formatChf(offer.totalRappen)}</span>{" "}
            {t.at(shopName(shops, offer.shopId))}
            {offer.seller && ` (${t.marketplace})`}
          </p>
          <PriceRating offer={offer} />
        </div>
      ) : (
        <p className="text-ink-2">{bestOffer(entry.offers) ? t.noFilteredOffer : t.noOffer}</p>
      )}
      <div className="flex flex-wrap items-start gap-2">
        <AddToBuild part={part} parts={parts} ready={ready} primary />
        <CompareToggle part={part} parts={parts} ready={ready} />
        {items.some((item) => item.slug === part.slug) && (
          <Link href="/" className="btn">
            {t.openBuild}
          </Link>
        )}
      </div>
      {failed && (
        <p className="text-sm text-ink-2">
          {catalog.buildFailed}{" "}
          <button
            type="button"
            className="link min-h-11"
            onClick={() => {
              retry();
              // Die Zeile verschwindet, der Fokus bleibt beim Teil.
              summary.current?.focus();
            }}
          >
            {catalog.retry}
          </button>
        </p>
      )}
      {ready && items.length > 0 && (
        <div className="max-w-xl space-y-2">
          {problems.map((check) => (
            <CheckMessage key={check.id} status={check.status} message={check.message} fix={check.fix} />
          ))}
          {fits && <CheckMessage status="compatible" message={t.fitsBuild} />}
        </div>
      )}
    </div>
  );
}
