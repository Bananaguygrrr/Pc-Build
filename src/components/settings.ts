"use client";

import { useSyncExternalStore } from "react";
import { DEFAULT_FAVORITE_SHOP, DEFAULT_FAVORITE_THRESHOLD } from "@/config/pricing";
import type { BuildItem, FavoriteRule, OfferFilters, UserLocation } from "@/domain/types";

export interface Settings {
  items: BuildItem[];
  location: UserLocation | null;
  filters: OfferFilters;
  favorite: FavoriteRule | null;
}

const STORAGE_KEY = "pc-build";

const defaults: Settings = {
  items: [],
  location: null,
  filters: { pickupWithinKm: null, deliveryOnly: false, domesticOnly: false },
  favorite: { shopId: DEFAULT_FAVORITE_SHOP, thresholdRappen: DEFAULT_FAVORITE_THRESHOLD },
};

const listeners = new Set<() => void>();
let cache: { raw: string | null; value: Settings } = { raw: null, value: defaults };

function read(): Settings {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    return cache.value;
  }
  if (raw !== cache.raw) {
    let stored: Partial<Settings> = {};
    try {
      stored = raw ? (JSON.parse(raw) as Partial<Settings>) : {};
    } catch {
      // Beschädigte Einträge werden durch die Standardwerte ersetzt.
    }
    cache = { raw, value: { ...defaults, ...stored } };
  }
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
