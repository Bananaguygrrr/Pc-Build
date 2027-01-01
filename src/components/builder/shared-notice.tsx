"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { updateSettings, useSettings } from "@/components/settings";
import { partName } from "@/components/shared/specs";
import type { BuildItem, Part } from "@/domain/types";
import { categoryNames } from "@/i18n/de";
import { builder } from "@/i18n/de/builder";
import { normalizeBuild, sameBuild } from "./items";

interface Props {
  shared: BuildItem[];
  /** Im Link steht die Grafikkarte hochkant. */
  sharedVertical: boolean;
  parts: Map<string, Part>;
  /** Die Teile aus dem Link sind geladen. */
  ready: boolean;
  /** `focus`: Die Meldung zum Rückgängigmachen soll den Fokus bekommen. */
  onLoad: (items: BuildItem[], focus: boolean) => void;
}

/**
 * Übernimmt einen Build aus `?b=`. Ein leerer oder gleicher eigener Build wird direkt gefüllt,
 * ein anderer erst nach Rückfrage ersetzt. Danach verschwindet der Parameter.
 */
export function SharedNotice({ shared, sharedVertical, parts, ready, onLoad }: Props) {
  const { items } = useSettings();
  // «apply»: ohne Rückfrage übernehmen.
  const [phase, setPhase] = useState<"waiting" | "apply" | "asking" | "accepted" | "dismissed">("waiting");
  const applied = useRef(false);
  const known = normalizeBuild(shared, parts);
  const gone = shared.filter((item) => !parts.has(item.slug)).length;

  // Entschieden wird einmal, sobald die Teile da sind.
  if (ready && phase === "waiting") {
    setPhase(known.length > 0 && (items.length === 0 || sameBuild(items, known)) ? "apply" : "asking");
  }

  const removeParameter = () => window.history.replaceState(null, "", "/");
  /** Mit den Teilen kommt auch die Lage der Grafikkarte aus dem Link. */
  const takeOrientation = () => updateSettings(() => ({ gpuVertical: sharedVertical }));

  // Vor dem Zeichnen, sonst blitzt zwischen Laden und Übernehmen der leere Zustand mit den Start-Builds auf.
  useLayoutEffect(() => {
    if (phase !== "apply" || applied.current) return;
    applied.current = true;
    if (!sameBuild(items, known)) onLoad(known, false);
    takeOrientation();
    removeParameter();
  });

  if (!ready || phase === "waiting" || phase === "dismissed") return null;
  const goneNote = gone > 0 && <p className="text-sm text-fair">{builder.sharedUnknownParts(gone)}</p>;
  if (phase !== "asking") return goneNote;

  const dismiss = () => {
    setPhase("dismissed");
    removeParameter();
    document.getElementById("parts-title")?.focus();
  };

  return (
    <section
      aria-labelledby="shared-title"
      className="space-y-3 rounded-panel border border-line-strong bg-surface p-4"
    >
      {known.length === 0 ? (
        <>
          <p id="shared-title" className="text-sm text-fair">
            {builder.sharedNothing}
          </p>
          <button type="button" className="btn" onClick={dismiss}>
            {builder.sharedDiscard}
          </button>
        </>
      ) : (
        <>
          <h2 id="shared-title" className="font-medium">
            {builder.sharedHeading}
          </h2>
          <ul className="text-sm text-ink-2">
            {known.map(({ slug, quantity }) => (
              <li key={slug}>
                {categoryNames[parts.get(slug)!.category]}: {quantity > 1 && `${quantity} × `}
                {partName(parts.get(slug)!)}
              </li>
            ))}
          </ul>
          {goneNote}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setPhase("accepted");
                onLoad(known, true);
                takeOrientation();
                removeParameter();
              }}
            >
              {builder.sharedAccept}
            </button>
            <button type="button" className="btn" onClick={dismiss}>
              {builder.sharedKeep}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
