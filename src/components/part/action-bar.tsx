"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { updateSettings, useSettings } from "@/components/settings";
import { useCatalog } from "@/components/use-catalog";
import { compareHref } from "@/domain/catalog";
import { categoryNames, common } from "@/i18n/de";
import { catalog as t } from "@/i18n/de/catalog";
import { announce, useNotice } from "./notice";

// Der Knopf verschwindet, der Fokus soll aber nicht an den Seitenanfang fallen.
const focusMain = () => document.getElementById("inhalt")?.focus({ preventScroll: true });

/**
 * Unten klebende Leiste: Rückmeldung nach Aktionen und die Auswahl zum Vergleichen.
 * Auf der Vergleichsseite ohne Auswahl, die steht dort schon.
 */
export function ActionBar({ selection = true }: { selection?: boolean }) {
  const compare = useSettings().compare;
  const chosen = selection ? compare : [];
  const notice = useNotice();
  const { entries } = useCatalog({ slugs: chosen });
  useEffect(() => () => announce(null), []);

  const category = entries.find(({ part }) => part.slug === chosen[0])?.part.category;
  const what = category && (chosen.length === 1 ? categoryNames[category] : t.categoryPlurals[category]);
  const open = chosen.length > 0 || notice !== null;

  return (
    <div
      data-action-bar={open || undefined}
      className={`sticky bottom-0 z-10 -mx-4 mt-6 px-4 sm:-mx-6 sm:px-6 ${open ? "space-y-2 border-t border-line-strong bg-raised pt-2 pb-[max(8px,env(safe-area-inset-bottom))]" : ""}`}
    >
      <div className="flex items-center gap-2">
        <p role="status" className="mr-auto text-sm">
          {notice?.text}
        </p>
        {notice?.undo && (
          <button
            type="button"
            className="btn"
            onClick={() => {
              notice.undo?.();
              announce(null);
            }}
          >
            {t.undo}
          </button>
        )}
        {notice && (
          <button
            type="button"
            className="btn w-11 shrink-0 px-0!"
            aria-label={common.close}
            onClick={() => {
              announce(null);
              focusMain();
            }}
          >
            <X aria-hidden size={16} strokeWidth={1.5} />
          </button>
        )}
      </div>
      {chosen.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-ink-2">{t.selection(chosen.length, what ?? t.parts)}</p>
          <div className="ml-auto flex gap-2">
            <button
              type="button"
              className="btn"
              aria-label={t.clearCompare}
              onClick={() => {
                updateSettings(() => ({ compare: [] }));
                focusMain();
              }}
            >
              {t.clear}
            </button>
            <Link href={compareHref(chosen)} className="btn btn-primary">
              {t.compareCount(chosen.length)}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
