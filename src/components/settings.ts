"use client";

import { useSyncExternalStore } from "react";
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
const MAX_QUANTITY = 16;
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

// Die Prüfung steht hier von Hand: Eine Bibliothek dafür wäre der grösste Teil des eigenen Codes im Browser.
/** Liest einen gespeicherten Wert, `undefined` heisst ungültig. */
type Reader<T> = (value: unknown) => T | undefined;

const nullable =
  <T>(read: Reader<T>): Reader<T | null> =>
  (value) =>
    value === null ? null : read(value);

const record = (value: unknown): Record<string, unknown> | undefined =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : undefined;

const isText = (value: unknown, max = Infinity): value is string => typeof value === "string" && value.length <= max;
const isNumber = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const isCount = (value: unknown, min: number, max: number): value is number =>
  Number.isInteger(value) && (value as number) >= min && (value as number) <= max;

const slug: Reader<string> = (value) =>
  isText(value, 80) && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value) ? value : undefined;

const item: Reader<BuildItem> = (value) => {
  const entry = record(value);
  const name = slug(entry?.slug);
  const quantity = entry?.quantity;
  return name !== undefined && isCount(quantity, 1, MAX_QUANTITY) ? { slug: name, quantity } : undefined;
};

const location: Reader<UserLocation> = (value) => {
  const { zip, city, lat, lon } = record(value) ?? {};
  return isText(zip) && /^\d{4}$/.test(zip) && isText(city) && isNumber(lat) && isNumber(lon)
    ? { zip, city, lat, lon }
    : undefined;
};

const filters: Reader<OfferFilters> = (value) => {
  const { pickupWithinKm: km, deliveryOnly, domesticOnly } = record(value) ?? {};
  const radius = km === null ? null : isNumber(km) && km > 0 ? km : undefined;
  return radius !== undefined && typeof deliveryOnly === "boolean" && typeof domesticOnly === "boolean"
    ? { pickupWithinKm: radius, deliveryOnly, domesticOnly }
    : undefined;
};

const favorite: Reader<FavoriteRule> = (value) => {
  const { shopId, thresholdRappen } = record(value) ?? {};
  return isText(shopId, 40) && isCount(thresholdRappen, 0, 100_000) ? { shopId, thresholdRappen } : undefined;
};

const budget: Reader<number> = (value) => (isCount(value, 0, 10_000_000) ? value : undefined);

/** Die Teile eines gespeicherten Builds werden erst danach geprüft. */
const savedBuild: Reader<Omit<SavedBuild, "items"> & { items: unknown }> = (value) => {
  const entry = record(value) ?? {};
  const { id, name, items, savedAt } = entry;
  return isText(id, 40) && isText(name, 60) && name.length > 0 && isText(savedAt) && "items" in entry
    ? { id, name, items, savedAt }
    : undefined;
};

function field<T>(read: Reader<T>, value: unknown, fallback: T): T {
  const result = read(value);
  return result === undefined ? fallback : result;
}

/** Nur die gültigen Einträge, ohne Doppelte. */
function list<T>(read: Reader<T>, value: unknown, key: (entry: T) => string, max: number): T[] {
  const seen = new Set<string>();
  return (Array.isArray(value) ? value : [])
    .flatMap((entry) => {
      const result = read(entry);
      if (result === undefined || seen.has(key(result))) return [];
      seen.add(key(result));
      return [result];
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
    location: field(nullable(location), stored.location, null),
    filters: field(filters, stored.filters, defaults.filters),
    // `null` heisst: bewusst ohne Lieblingsshop.
    favorite: "favorite" in stored ? field(nullable(favorite), stored.favorite, defaults.favorite) : defaults.favorite,
    budgetRappen: field(nullable(budget), stored.budgetRappen, null),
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
