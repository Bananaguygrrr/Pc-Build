"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { updateSettings, useSettings } from "@/components/settings";
import { partName } from "@/components/shared/specs";
import { useHydrated } from "@/components/shared/use-hydrated";
import type { BuildItem, Part } from "@/domain/types";
import { categoryNames } from "@/i18n/de";
import { builder } from "@/i18n/de/builder";
import { sameBuild } from "./items";

/**
 * Übernimmt einen Build aus `?b=`. Ein leerer eigener Build wird direkt gefüllt,
 * ein anderer erst nach Rückfrage ersetzt. Danach verschwindet der Parameter.
 */
export function SharedNotice({ shared, parts }: { shared: BuildItem[]; parts: Map<string, Part> }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const { items } = useSettings();
  const known = shared.filter((item) => parts.has(item.slug));
  const unknown = known.length < shared.length;
  const conflict = hydrated && items.length > 0 && !sameBuild(items, known);

  useEffect(() => {
    let done = false;
    updateSettings((current) => {
      done = current.items.length === 0 || sameBuild(current.items, known);
      return done ? { items: known } : {};
    });
    // Fehlt ein Teil, bleibt die Adresse stehen, damit der Hinweis sichtbar bleibt.
    if (done && !unknown) router.replace("/", { scroll: false });
    // Nur beim ersten Anzeigen des Links, spätere Änderungen gehören zum eigenen Build.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!conflict) {
    return unknown ? <p className="mb-6 text-sm text-fair">{builder.sharedUnknownParts}</p> : null;
  }

  const close = () => router.replace("/", { scroll: false });
  return (
    <section aria-labelledby="shared-title" className="mb-6 rounded-panel border border-line-strong bg-surface p-4">
      <h2 id="shared-title" className="font-medium">
        {builder.sharedHeading}
      </h2>
      <ul className="mt-2 text-sm text-ink-2">
        {known.map(({ slug, quantity }) => (
          <li key={slug}>
            {categoryNames[parts.get(slug)!.category]}: {quantity > 1 && `${quantity} × `}
            {partName(parts.get(slug)!)}
          </li>
        ))}
      </ul>
      {unknown && <p className="mt-2 text-sm text-fair">{builder.sharedUnknownParts}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          className="btn btn-primary"
          disabled={known.length === 0}
          onClick={() => {
            updateSettings(() => ({ items: known }));
            close();
          }}
        >
          {builder.sharedAccept}
        </button>
        <button type="button" className="btn" onClick={close}>
          {builder.sharedKeep}
        </button>
      </div>
    </section>
  );
}
