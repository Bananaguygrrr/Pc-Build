import type { Metadata } from "next";
import { getShopData } from "@/db/queries";
import { compareText as t } from "@/i18n/de/catalog";
import { CompareView } from "./compare-view";

export const dynamic = "force-dynamic";

/** Jede Auswahl hat eine eigene Adresse, in Suchmaschinen gehört keine davon. */
export const metadata: Metadata = { title: t.title, robots: { index: false } };

export default async function ComparePage() {
  const { shops, branches } = await getShopData();
  return <CompareView shops={shops} branches={branches} />;
}
