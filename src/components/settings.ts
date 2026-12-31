"use client";

import { useSyncExternalStore } from "react";
import * as z from "zod/mini";
import { DEFAULT_FAVORITE_SHOP, DEFAULT_FAVORITE_THRESHOLD } from "@/config/pricing";
import type { BuildItem, FavoriteRule, OfferFilters, UserLocation } from "@/domain/types";

export interface SavedBuild {
  id: string;
  name: string;
  items: BuildItem[];
  /** ISO-Zeitstempel. */
  savedAt: string;
}

export interface Settings {
  items: BuildItem[];
  location: UserLocation | null;
  filters: OfferFilters;
  favorite: FavoriteRule | null;
  budgetRappen: number | null;
  saved: SavedBuild[];
  /** Teile im Vergleich, höchstens `MAX_COMPARE` aus derselben Kategorie. */
  compare: string[];
}

export const MAX_SAVED_BUILDS = 20;
export const MAX_COMPARE = 3;
const MAX_ITEMS = 16;
const STORAGE_KEY = "pc-build";

const defaults: Settings = {
  items: [],
  location: null,
  filters: { pickupWithinKm: null, deliveryOnly: false, domesticOnly: false },
  favorite: { shopId: DEFAULT_FAVORITE_SHOP, thresholdRappen: DEFAULT_FAVORITE_THRESHOLD },
  budgetRappen: null,
  saved: [],
  compare: [],
};

const slug = z.string().check(z.maxLength(80), z.regex(/^[a-z0-9]+(-[a-z0-9]+)*$/));
const item = z.object({ slug, quantity: z.int().check(z.gte(1), z.lte(16)) });
const location = z.nullable(
  z.object({ zip: z.string().check(z.regex(/^\d{4}$/)), city: z.string(), lat: z.number(), lon: z.number() }),
);
const filters = z.object({
  pickupWithinKm: z.nullable(z.number().check(z.positive())),
  deliveryOnly: z.boolean(),
  domesticOnly: z.boolean(),
});
const favorite = z.nullable(
  z.object({ shopId: z.string().check(z.maxLength(40)), thresholdRappen: z.int().check(z.gte(0), z.lte(100_000)) }),
);
const budget = z.nullable(z.int().check(z.gte(0), z.lte(10_000_000)));
const savedBuild = z.object({
  id: z.string().check(z.maxLength(40)),
  name: z.string().check(z.minLength(1), z.maxLength(60)),
  items: z.unknown(),
  savedAt: z.string(),
});

function field<T>(schema: z.ZodMiniType<T>, value: unknown, fallback: T): T {
  const result = schema.safeParse(value);
  return result.success ? result.data : fallback;
}

/** Nur die gültigen Einträge, ohne Doppelte. */
function list<T>(schema: z.ZodMiniType<T>, value: unknown, key: (entry: T) => string, max: number): T[] {
  const seen = new Set<string>();
  return (Array.isArray(value) ? value : [])
    .flatMap((entry) => {
      const result = schema.safeParse(entry);
      if (!result.success || seen.has(key(result.data))) return [];
      seen.add(key(result.data));
      return [result.data];
    })
    .slice(0, max);
}

const items = (value: unknown) => list(item, value, (entry) => entry.slug, MAX_ITEMS);

/** Liest gespeicherte Einstellungen. Ungültiges fällt einzeln auf den Standardwert zurück. */
export function parseSettings(raw: string | null): Settings {
  let stored: Record<string, unknown> = {};
  try {
    const data: unknown = raw ? JSON.parse(raw) : null;
    if (data && typeof data === "object") stored = data as Record<string, unknown>;
  } catch {
    // Beschädigte Einträge werden durch die Standardwerte ersetzt.
  }
  return {
    items: items(stored.items),
    location: field(location, stored.location, null),
    filters: field(filters, stored.filters, defaults.filters),
    // `null` heisst: bewusst ohne Lieblingsshop.
    favorite: "favorite" in stored ? field(favorite, stored.favorite, defaults.favorite) : defaults.favorite,
    budgetRappen: field(budget, stored.budgetRappen, null),
    saved: list(savedBuild, stored.saved, (build) => build.id, MAX_SAVED_BUILDS)
      .map((build) => ({ ...build, items: items(build.items) }))
      .filter((build) => build.items.length > 0),
    compare: list(slug, stored.compare, (entry) => entry, MAX_COMPARE),
  };
}

/** Legt `build` zuoberst ab, ein gleichnamiger wird ersetzt. `null`, wenn die Liste voll ist. */
export function addSavedBuild(saved: SavedBuild[], build: SavedBuild): SavedBuild[] | null {
  const others = saved.filter((other) => other.name !== build.name);
  return others.length < MAX_SAVED_BUILDS ? [build, ...others] : null;
}

/** Stellt einen gelöschten Build an seiner Stelle wieder her. */
export function restoreSavedBuild(saved: SavedBuild[], build: SavedBuild, index: number): SavedBuild[] {
  const others = saved.filter((other) => other.id !== build.id);
  return [...others.slice(0, index), build, ...others.slice(index)].slice(0, MAX_SAVED_BUILDS);
}

/**
 * Läuft als Skript vor der Hydration. Ist ein Build gespeichert, markiert es das Elternelement,
 * damit nicht kurz der leere Zustand erscheint.
 */
export const MARK_STORED_BUILD = `try{if(JSON.parse(localStorage.getItem("${STORAGE_KEY}")).items.length)document.currentScript.parentElement.dataset.build=""}catch{}`;

const listeners = new Set<() => void>();
let cache: { raw: string | null; value: Settings } = { raw: null, value: defaults };

function read(): Settings {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    return cache.value;
  }
  if (raw !== cache.raw) cache = { raw, value: parseSettings(raw) };
  return cache.value;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function emit() {
  for (const listener of listeners) listener();
}

export function updateSettings(change: (current: Settings) => Partial<Settings>) {
  const next = { ...read(), ...change(read()) };
  cache = { raw: cache.raw, value: next };
  try {
    const raw = JSON.stringify(next);
    localStorage.setItem(STORAGE_KEY, raw);
    cache.raw = raw;
  } catch {
    // Ohne Speicherzugriff gilt die Änderung nur für diese Sitzung.
  }
  emit();
}

export function clearSettings() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nichts gespeichert, also nichts zu löschen.
  }
  cache = { raw: null, value: defaults };
  emit();
}

export function useSettings(): Settings {
  return useSyncExternalStore(subscribe, read, () => defaults);
}
