import type { Metadata } from "next";
import { getCatalog } from "@/db/queries";
import { CATEGORIES, type RatedOffer } from "@/domain/types";
import { catalog as t } from "@/i18n/de/catalog";
import { CatalogView } from "./catalog-view";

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

/** Ohne die langen Texte und Links, die die Liste nicht zeigt. */
function slim(offer: RatedOffer): RatedOffer {
  return { ...offer, url: "", source: "", deliveryNote: null, rating: { ...offer.rating, reason: "" } };
}

export default async function CatalogPage() {
  const { entries, shops, branches } = await getCatalog();
  return (
    <CatalogView
      entries={entries.map((entry) => ({ ...entry, offers: entry.offers.map(slim) }))}
      shops={shops}
      branches={branches}
    />
  );
}
