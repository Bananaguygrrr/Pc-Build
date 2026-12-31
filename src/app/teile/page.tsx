import type { Metadata } from "next";
import { getCatalog } from "@/data/queries";
import { CATEGORIES, type ListedOffer, type RatedOffer } from "@/domain/types";
import { catalog as t } from "@/i18n/de/catalog";
import { CatalogView } from "./catalog-view";

// Suche und Kategorie stehen in der Adresse. Vorab gerendert käme die Liste erst im Browser.
export const dynamic = "force-dynamic";

interface Props {
  searchParams: Promise<{ kategorie?: string | string[]; q?: string | string[] }>;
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

/** Nur was die Liste zeigt und filtert. Jedes weitere Feld bremst das Laden auf dem Handy. */
function listed({ shopId, seller, pickup, totalRappen, buyable, rating }: RatedOffer): ListedOffer {
  const { color, provisional, reference } = rating;
  return { shopId, seller, pickup, totalRappen, buyable, rating: { color, provisional, reference } };
}

export default function CatalogPage() {
  const { entries, shops, branches } = getCatalog();
  return (
    <CatalogView
      entries={entries.map(({ part, offers }) => ({ part, offers: offers.map(listed) }))}
      shops={shops}
      branches={branches}
    />
  );
}
