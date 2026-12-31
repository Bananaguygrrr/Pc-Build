import { Info } from "lucide-react";
import { LocationPanel } from "@/components/location/location-panel";
import { common } from "@/i18n/de";
import { HeaderSearch } from "./header-search";
import { NavLinks } from "./nav-links";
import { Wordmark } from "./wordmark";

export function Header() {
  return (
    <header>
      <p className="flex items-center justify-center gap-2 border-b border-line bg-surface px-4 py-2 text-center text-[13px] text-ink-2">
        <Info size={16} strokeWidth={1.5} aria-hidden="true" className="shrink-0" />
        {common.demoBanner}
      </p>
      <div className="border-b border-line">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-1 px-3 sm:gap-3 sm:px-6">
          <Wordmark />
          <NavLinks />
          <div className="ml-auto flex min-w-0 flex-1 items-center justify-end gap-1 sm:gap-2">
            <HeaderSearch />
            <LocationPanel />
          </div>
        </div>
      </div>
    </header>
  );
}
