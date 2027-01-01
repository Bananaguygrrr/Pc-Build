import type { Metadata } from "next";
import { getShops, searchParts } from "@/data/queries";
import { NO_FILTERS, readCatalogState } from "@/domain/catalog";
import { CATEGORIES, type ListedOffer, type RatedOffer } from "@/domain/types";
import { catalog as t } from "@/i18n/de/catalog";
import { CatalogView } from "./catalog-view";

// Suche und Kategorie stehen in der Adresse. Vorab gerendert käme die Liste erst im Browser.
export const dynamic = "force-dynamic";

const PAGE_SIZE = 40;

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { kategorie, q } = await searchParams;
  const category = CATEGORIES.find((candidate) => candidate === kategorie);
  const title = category ? t.categoryPlurals[category] : t.title;
  return {
    title,
    description: t.description(title),
    alternates: { canonical: category ? `/teile?kategorie=${category}` : "/teile" },
    // Suchergebnisse gehören nicht in Suchmaschinen.
    robots: q ? { index: false } : undefined,
  };
}

/** Nur was die Liste zeigt. Jedes weitere Feld bremst das Laden auf dem Handy. */
function listed({ shopId, seller, totalRappen, buyable, rating }: RatedOffer): ListedOffer {
  const { color, provisional, reference } = rating;
  return { shopId, seller, totalRappen, buyable, rating: { color, provisional, reference } };
}

export default async function CatalogPage({ searchParams }: Props) {
  const params = new URLSearchParams(
    Object.entries(await searchParams).flatMap(([key, value]) => (value === undefined ? [] : [[key, [value].flat()[0]!]])),
  );
  const state = readCatalogState(params);
  const wanted = /^\d{1,4}$/.test(params.get("seite") ?? "") ? Math.max(1, Number(params.get("seite"))) : 1;
  const search = (page: number) => searchParts({ ...state, offset: (page - 1) * PAGE_SIZE, limit: PAGE_SIZE });

  let result = search(wanted);
  const pages = Math.max(1, Math.ceil(result.total / PAGE_SIZE));
  const page = Math.min(wanted, pages);
  if (page !== wanted) result = search(page);

  // Nichts gefunden: Gibt es Treffer in anderen Kategorien, sagt die Seite das.
  let elsewhere = 0;
  if (state.category && state.query && result.total === 0) {
    const count = (category: typeof state.category | null) =>
      searchParts({ ...state, category, filters: NO_FILTERS, offset: 0, limit: 0 }).total;
    elsewhere = count(null) - count(state.category);
  }

  return (
    <CatalogView
      rows={result.entries.map(({ part, offers }) => ({ part, offers: offers.map(listed) }))}
      total={result.total}
      page={page}
      pages={pages}
      facets={result.facets}
      elsewhere={elsewhere}
      shops={getShops()}
    />
  );
}
