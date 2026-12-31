import type { Metadata } from "next";
import { getShopData } from "@/data/queries";
import { compareText as t } from "@/i18n/de/catalog";
import { CompareView } from "./compare-view";

// Die Auswahl steht in der Adresse. Vorab gerendert käme die Tabelle erst im Browser.
export const dynamic = "force-dynamic";

/** Jede Auswahl hat eine eigene Adresse, in Suchmaschinen gehört keine davon. */
export const metadata: Metadata = { title: t.title, robots: { index: false } };

export default function ComparePage() {
  const { shops, branches } = getShopData();
  return <CompareView shops={shops} branches={branches} />;
}
