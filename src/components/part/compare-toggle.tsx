"use client";

import { Check } from "lucide-react";
import { MAX_COMPARE, updateSettings, useSettings } from "@/components/settings";
import { partName } from "@/components/shared/specs";
import { toggleCompare } from "@/domain/catalog";
import type { Part } from "@/domain/types";
import { catalog as t } from "@/i18n/de/catalog";
import { announce, dismissInfo } from "./notice";

interface Props {
  part: Part;
  /** Muss die verglichenen Teile derselben Kategorie enthalten. */
  parts: Map<string, Part>;
  /** `false`, solange diese Teile noch laden. */
  ready?: boolean;
}

export function CompareToggle({ part, parts, ready = true }: Props) {
  const { compare } = useSettings();
  const selected = compare.includes(part.slug);

  function toggle() {
    const sameCategory = (slug: string) => parts.get(slug)?.category === part.category;
    const next = toggleCompare(compare, part.slug, sameCategory, MAX_COMPARE);
    updateSettings(() => ({ compare: next.compare }));
    // Dazu und weg zeigt der Knopf selbst, gemeldet wird nur, was sonst unklar bliebe.
    if (next.change === "full") announce({ text: t.compareFull(MAX_COMPARE) });
    else if (next.change === "restarted") announce({ text: t.compareRestarted(t.categoryPlurals[part.category]) });
    else dismissInfo();
  }

  return (
    <button
      type="button"
      className="btn px-3! aria-pressed:border-accent aria-pressed:bg-raised"
      aria-pressed={selected}
      aria-label={`${t.compare}: ${partName(part)}`}
      disabled={!ready}
      onClick={toggle}
    >
      {selected && <Check aria-hidden size={16} strokeWidth={1.5} />}
      {t.compare}
    </button>
  );
}
