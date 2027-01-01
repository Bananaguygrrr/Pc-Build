"use client";

import { useEffect, useState } from "react";
import type { SearchResult } from "@/data/queries";
import { remember } from "./use-catalog";

/** Beim Tippen erst suchen, wenn kurz Ruhe ist. */
const DELAY_MS = 200;

/** Ergebnis von `/api/search`. Bis das neue da ist, bleibt das alte stehen. */
export function useSearch(query: string) {
  const [result, setResult] = useState<{ query: string; data: SearchResult | null }>({ query, data: null });
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/search?${query}`, { signal: controller.signal });
        if (!response.ok) throw new Error(String(response.status));
        const data = (await response.json()) as SearchResult;
        remember(data.entries);
        setResult({ query, data });
        setFailed(false);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }, DELAY_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, attempt]);

  return {
    data: result.data,
    loading: !failed && result.query !== query,
    failed,
    retry() {
      setFailed(false);
      setAttempt(attempt + 1);
    },
  };
}
