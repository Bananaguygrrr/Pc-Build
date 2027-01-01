"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import type { CatalogEntry, Category } from "@/domain/types";

// Teile und Angebote werden erst geladen, wenn eine Ansicht sie braucht, und für die Sitzung behalten.
const entries = new Map<string, CatalogEntry>();
const loaded = new Set<string>();
const pending = new Set<string>();
const failed = new Set<string>();
const listeners = new Set<() => void>();
let version = 0;

function changed() {
  version++;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Teile, die schon anderswo geladen wurden, etwa von der Suche. */
export function remember(found: CatalogEntry[]) {
  for (const entry of found) entries.set(entry.part.slug, entry);
  changed();
}

/** Höchstzahl an Teilen, die `/api/catalog` auf einmal annimmt. */
const BATCH = 32;

/** `keys` sind «category:gpu» oder «slug:…». */
function load(keys: string[]) {
  const wanted = keys.filter((key) => !loaded.has(key) && !pending.has(key) && !failed.has(key));
  for (const key of wanted) pending.add(key);
  for (let start = 0; start < wanted.length; start += BATCH) void request(wanted.slice(start, start + BATCH));
}

async function request(wanted: string[]) {
  const params = new URLSearchParams(wanted.map((key) => key.split(":") as [string, string]));
  try {
    const response = await fetch(`/api/catalog?${params}`);
    if (!response.ok) throw new Error(String(response.status));
    for (const entry of (await response.json()) as CatalogEntry[]) entries.set(entry.part.slug, entry);
    for (const key of wanted) loaded.add(key);
  } catch {
    for (const key of wanted) failed.add(key);
  } finally {
    for (const key of wanted) pending.delete(key);
    changed();
  }
}

const keysOf = (categories: Category[], slugs: string[]) => [
  ...categories.map((category) => `category:${category}`),
  ...slugs.filter((slug) => !entries.has(slug)).map((slug) => `slug:${slug}`),
];

export function useCatalog({ categories = [], slugs = [] }: { categories?: Category[]; slugs?: string[] }) {
  const current = useSyncExternalStore(subscribe, () => version, () => 0);
  const request = JSON.stringify([categories, slugs]);
  const keys = keysOf(categories, slugs);
  const missing = keys.join(",");

  useEffect(() => {
    if (missing) load(missing.split(","));
  }, [missing]);

  const found = useMemo(() => {
    const [wantedCategories, wantedSlugs] = JSON.parse(request) as [Category[], string[]];
    return [...entries.values()].filter(
      ({ part }) => wantedCategories.includes(part.category) || wantedSlugs.includes(part.slug),
    );
    // `current` ändert sich, sobald neue Einträge geladen sind.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request, current]);

  return {
    entries: found,
    loading: keys.some((key) => !loaded.has(key) && !failed.has(key)),
    failed: keys.some((key) => failed.has(key)),
    retry() {
      for (const key of keys) failed.delete(key);
      changed();
      load(keys);
    },
  };
}
