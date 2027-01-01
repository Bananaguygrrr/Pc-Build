import type { Metadata } from "next";
import { Builder } from "@/components/builder/builder";
import { summarizeStarter } from "@/components/builder/view";
import { starterBuilds } from "@/data/starter-builds";
import { getEntries, getShops } from "@/data/queries";
import { decodeBuild, isVertical } from "@/domain/share-decode";
import { builder } from "@/i18n/de/builder";

export const metadata: Metadata = {
  description: builder.description,
  alternates: { canonical: "/" },
};

export default async function HomePage({ searchParams }: { searchParams: Promise<{ b?: string | string[] }> }) {
  // Vom Katalog gehen nur die Preise der Start-Builds an den Browser, alles andere lädt er selbst.
  const { b } = await searchParams;
  const shops = getShops();
  const entries = getEntries({ slugs: starterBuilds.flatMap((build) => build.items.map((item) => item.slug)) });
  const shared = typeof b === "string" ? decodeBuild(b) : null;
  return (
    <>
      {b !== undefined && !shared && (
        <p className="mb-4 rounded-panel border border-line bg-surface p-4 text-sm text-fair">
          {builder.sharedInvalid}
        </p>
      )}
      <Builder
        shops={shops}
        starters={starterBuilds.map((build) => summarizeStarter(build, entries, shops))}
        shared={shared}
        sharedVertical={typeof b === "string" && isVertical(b)}
      />
    </>
  );
}
