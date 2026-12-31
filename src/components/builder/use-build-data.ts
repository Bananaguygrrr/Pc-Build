import { useMemo } from "react";
import { useSettings } from "@/components/settings";
import { COUNTRY } from "@/components/shared/offers";
import { useHydrated } from "@/components/shared/use-hydrated";
import { useCatalog } from "@/components/use-catalog";
import { calculateBuild } from "@/domain/build-totals";
import { checkCompatibility } from "@/domain/compatibility";
import { filterOffers } from "@/domain/location";
import { cheaperSwaps, fixSwaps } from "@/domain/swaps";
import type { Branch, BuildItem, CatalogEntry, Category, Part, Shop, SwapSuggestion } from "@/domain/types";
import { withParts } from "./items";
import { builderView, isProblem, missingReason, solutionCategory, swapCategories } from "./view";

const partsOf = (entries: CatalogEntry[]) => new Map<string, Part>(entries.map(({ part }) => [part.slug, part]));

interface Options {
  shops: Shop[];
  branches: Branch[];
  shared: BuildItem[] | null;
  /** Kategorie der offenen Teileauswahl. */
  picking: Category | null;
  /** Gewählte Kaufvariante; ihr gelten auch die Tauschvorschläge. */
  variantId: string | null;
}

/** Gespeicherter Build mit nachgeladenen Teilen, Prüfungen, Preisen und Tauschvorschlägen. */
export function useBuildData({ shops, branches, shared, picking, variantId }: Options) {
  const settings = useSettings();
  const hydrated = useHydrated();
  const { filters, location, favorite } = settings;

  // Geladen wird nur, was gebraucht wird: zuerst die Teile des Builds und des Links.
  const build = useCatalog({
    slugs: hydrated ? [...new Set([...settings.items, ...(shared ?? [])].map((item) => item.slug))] : [],
  });
  const ready = hydrated && !build.loading && !build.failed;
  const buildParts = useMemo(() => partsOf(build.entries), [build.entries]);
  const items = useMemo(() => settings.items.filter((item) => buildParts.has(item.slug)), [settings.items, buildParts]);
  const checks = useMemo(() => checkCompatibility(withParts(items, buildParts)), [items, buildParts]);
  const problems = checks.filter(isProblem);

  // Danach die Kategorien für Tauschvorschläge, die der Teileauswahl erst beim Öffnen.
  const compared = useCatalog({ categories: ready ? swapCategories(items, buildParts, problems) : [] });
  const picked = useCatalog({ categories: picking ? [picking] : [] });

  const entries = useMemo(() => {
    const all = [...build.entries, ...compared.entries, ...picked.entries];
    return [...new Map(all.map((entry) => [entry.part.slug, entry])).values()];
  }, [build.entries, compared.entries, picked.entries]);
  const parts = useMemo(() => partsOf(entries), [entries]);
  const filtered = useMemo(
    () =>
      new Map(
        entries.map((entry) => [
          entry.part.slug,
          { ...entry, offers: filterOffers(entry.offers, filters, { shops, branches, location, country: COUNTRY }) },
        ]),
      ),
    [entries, filters, location, shops, branches],
  );
  const prices = useMemo(() => {
    const lines = items.map((item) => ({ ...item, offers: filtered.get(item.slug)?.offers ?? [] }));
    return calculateBuild(lines, shops, favorite);
  }, [items, filtered, shops, favorite]);

  const swapsReady = ready && !compared.loading && !compared.failed;
  const { cheaper, fixes } = useMemo(() => {
    if (!swapsReady) return { cheaper: [], fixes: new Map<string, SwapSuggestion[]>() };
    const candidates = [...filtered.values()];
    return {
      cheaper: cheaperSwaps(items, candidates, shops, favorite, variantId),
      fixes: new Map(
        checks.filter(isProblem).map((check) => [check.id, fixSwaps(check, items, candidates, shops, favorite, variantId)]),
      ),
    };
  }, [swapsReady, items, filtered, shops, checks, favorite, variantId]);

  const chosenParts = withParts(items, buildParts);
  const filledCategories = new Set(chosenParts.map(({ part }) => part.category));

  return {
    settings,
    hydrated,
    ready,
    view: builderView({
      hydrated,
      shared: shared !== null,
      count: settings.items.length,
      loading: build.loading,
      failed: build.failed,
    }),
    build,
    compared,
    picked,
    items,
    chosenParts,
    filledCategories,
    parts,
    buildParts,
    filtered,
    checks,
    /** Jeder Befund mit der Kategorie, bei der er sich lösen lässt. */
    problems: problems.map((check) => ({ check, solveIn: solutionCategory(check, filledCategories) })),
    cheaper,
    fixes,
    prices,
    missingNote: (slug: string, onlyShop: string | null) =>
      missingReason(
        build.entries.find((entry) => entry.part.slug === slug)?.offers ?? [],
        filtered.get(slug)?.offers ?? [],
        onlyShop,
      ),
  };
}
