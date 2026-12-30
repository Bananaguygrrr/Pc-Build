import Link from "next/link";
import { site } from "@/config/site";
import { layout } from "@/i18n/de/layout";

/** Name mit Masslinie: zwei Endstriche und die Strecke dazwischen. */
export function Wordmark() {
  return (
    <Link href="/" aria-label={layout.homeLabel} className="flex min-h-11 items-center gap-2 text-base font-semibold">
      <svg width="24" height="16" viewBox="0 0 24 16" aria-hidden="true" className="text-accent">
        <path d="M2 2v12M22 2v12M2 8h20M6 5 3 8l3 3M18 5l3 3-3 3" fill="none" stroke="currentColor" strokeWidth="1.5" />
      </svg>
      {site.name}
    </Link>
  );
}
