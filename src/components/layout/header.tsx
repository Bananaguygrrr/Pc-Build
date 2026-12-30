import { Info } from "lucide-react";
import Link from "next/link";
import { common } from "@/i18n/de";
import { layout } from "@/i18n/de/layout";
import { Wordmark } from "./wordmark";

export function Header() {
  return (
    <header>
      <p className="flex items-center justify-center gap-2 border-b border-line bg-surface px-4 py-2 text-center text-[13px] text-ink-2">
        <Info size={16} strokeWidth={1.5} aria-hidden="true" className="shrink-0" />
        {common.demoBanner}
      </p>
      <div className="border-b border-line">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
          <Wordmark />
          <nav aria-label={layout.mainNavLabel}>
            <Link href="/methodik" className="flex min-h-11 items-center text-sm text-ink-2 hover:text-ink">
              {layout.methodology}
            </Link>
          </nav>
        </div>
      </div>
    </header>
  );
}
