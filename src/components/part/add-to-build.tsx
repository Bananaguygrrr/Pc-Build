"use client";

import { Check, Plus } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { putPart, removePart } from "@/components/builder/items";
import { updateSettings, useSettings } from "@/components/settings";
import { partName } from "@/components/shared/specs";
import type { Part } from "@/domain/types";
import { catalog as texts } from "@/i18n/de/catalog";
import { part as t } from "@/i18n/de/part";
import { replacedPart } from "./build-fit";
import { announce } from "./notice";

interface Props {
  part: Part;
  /** Muss die Teile des gespeicherten Builds enthalten, sonst würde nichts ersetzt. */
  parts: Map<string, Part>;
  /** `false`, solange diese Teile noch laden. */
  ready?: boolean;
  /** Hauptaktion der Teilseite, mit ausführlicher Beschriftung. */
  primary?: boolean;
}

export function AddToBuild({ part, parts, ready = true, primary = false }: Props) {
  const { items } = useSettings();
  const inBuild = items.some((item) => item.slug === part.slug);
  const replaced = replacedPart(items, parts, part);
  const name = partName(part);
  const done = useRef<HTMLParagraphElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const added = useRef(false);
  const replacesId = useId();

  // Der Knopf verschwindet beim Hinzufügen, der Fokus geht auf «Im Build».
  useEffect(() => {
    if (inBuild && added.current) {
      added.current = false;
      done.current?.focus();
    }
  }, [inBuild]);

  function add() {
    const previous = items.find((item) => item.slug === replaced?.slug);
    const known = new Map(parts).set(part.slug, part);
    added.current = true;
    updateSettings((current) => ({ items: putPart(current.items, known, part) }));
    announce({
      text: replaced ? texts.replaced(name, partName(replaced)) : texts.added(name),
      undo: () => {
        updateSettings((current) => ({
          items: previous
            ? current.items.map((item) => (item.slug === part.slug ? previous : item))
            : removePart(current.items, part.slug),
        }));
        requestAnimationFrame(() => button.current?.focus());
      },
    });
  }

  if (inBuild) {
    return (
      <p ref={done} tabIndex={-1} className="flex min-h-11 items-center gap-2 px-1 text-sm font-medium">
        <Check aria-hidden size={16} strokeWidth={1.5} />
        {texts.inBuild}
      </p>
    );
  }
  const label = !primary ? texts.addToBuild : replaced ? t.replaceInBuild : t.addToBuild;
  return (
    <div className={`flex flex-col gap-1 ${primary ? "items-start" : "items-end"}`}>
      <button
        ref={button}
        type="button"
        className={`btn ${primary ? "btn-primary" : "px-3!"}`}
        disabled={!ready}
        aria-label={primary ? undefined : `${texts.addToBuild}: ${name}`}
        aria-describedby={replaced ? replacesId : undefined}
        onClick={add}
      >
        <Plus aria-hidden size={16} strokeWidth={1.5} />
        {label}
      </button>
      {replaced && (
        <p id={replacesId} className={`max-w-56 text-xs text-balance text-ink-3 ${primary ? "" : "text-right"}`}>
          {texts.replaces(partName(replaced))}
        </p>
      )}
    </div>
  );
}
