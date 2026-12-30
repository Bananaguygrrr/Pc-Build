"use client";

import { Check, Plus } from "lucide-react";
import Link from "next/link";
import { putPart, withParts } from "@/components/builder/items";
import { updateSettings, useSettings } from "@/components/settings";
import { partName } from "@/components/shared/specs";
import { CheckMessage } from "@/components/shared/status";
import { checkCompatibility } from "@/domain/compatibility";
import { MULTI_CATEGORIES, type Part } from "@/domain/types";
import { part as t } from "@/i18n/de/part";

/** «Zum Build hinzufügen» samt Prüfung gegen den gespeicherten Build. */
export function AddToBuild({ part, allParts }: { part: Part; allParts: Part[] }) {
  const { items } = useSettings();
  const parts = new Map(allParts.map((candidate) => [candidate.slug, candidate]));
  const inBuild = items.some((item) => item.slug === part.slug);
  const replaced = MULTI_CATEGORIES.has(part.category)
    ? undefined
    : items.map((item) => parts.get(item.slug)).find((other) => other?.category === part.category);
  const simulated = withParts(putPart(items, parts, part), parts);
  const checks = checkCompatibility(simulated).filter((check) => check.categories.includes(part.category));
  const problems = checks.filter((check) => ["incompatible", "warning", "unknown"].includes(check.status));
  const hasOthers = simulated.length > 1;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {inBuild ? (
          <p className="flex min-h-11 items-center gap-2 text-sm font-medium">
            <Check aria-hidden size={16} strokeWidth={1.5} />
            {t.inBuild}
          </p>
        ) : (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => updateSettings((current) => ({ items: putPart(current.items, parts, part) }))}
          >
            <Plus aria-hidden size={16} strokeWidth={1.5} />
            {replaced ? t.replaceInBuild(partName(replaced)) : t.addToBuild}
          </button>
        )}
        {items.length > 0 && (
          <Link href="/" className="btn">
            {t.openBuild}
          </Link>
        )}
      </div>
      {hasOthers &&
        (problems.length > 0 ? (
          problems.map((check) => <CheckMessage key={check.id} status={check.status} message={check.message} />)
        ) : checks.some((check) => check.status === "compatible") ? (
          <CheckMessage status="compatible" message={t.fitsBuild} />
        ) : null)}
    </div>
  );
}
