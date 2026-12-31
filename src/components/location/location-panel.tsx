"use client";

import { MapPin, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { useSettings } from "@/components/settings";
import { LocationFilters } from "@/components/shared/location-filters";
import { LOCATION_PANEL_ID } from "@/components/shared/offers";
import { common } from "@/i18n/de";
import { locationText as text } from "@/i18n/de/location";

/** Standort im Seitenkopf. Das Feld öffnet sich auch aus den Seiten, per `popoverTarget`. */
export function LocationPanel() {
  const { location, filters } = useSettings();
  const [opened, setOpened] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const active = filters.deliveryOnly || (filters.pickupWithinKm !== null && location !== null);
  const label = text.panelButton(location ? `${location.zip} ${location.city}` : text.noPlace);

  return (
    <>
      <button
        type="button"
        popoverTarget={LOCATION_PANEL_ID}
        className="btn relative shrink-0 gap-1! px-2!"
        aria-label={active ? `${label}, ${text.filtersActive}` : label}
      >
        <MapPin aria-hidden size={16} strokeWidth={1.5} />
        <span>
          {location?.zip ?? text.zipLabel}
          {location && <span className="hidden lg:inline"> {location.city}</span>}
        </span>
        {active && <span aria-hidden className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-accent" />}
      </button>
      <div
        ref={panel}
        id={LOCATION_PANEL_ID}
        popover="auto"
        role="dialog"
        aria-labelledby={titleId}
        tabIndex={-1}
        onToggle={(event) => {
          if (event.newState !== "open") return;
          setOpened(true);
          panel.current?.focus();
        }}
        className="fixed inset-x-0 top-auto bottom-0 m-0 max-h-[85dvh] w-full max-w-none overflow-y-auto rounded-t-panel border border-line-strong bg-surface p-4 text-ink backdrop:bg-black/60 sm:top-24 sm:right-[max(1.5rem,calc((100vw-72rem)/2+1.5rem))] sm:bottom-auto sm:left-auto sm:max-h-[calc(100dvh-7rem)] sm:w-[360px] sm:rounded-panel"
      >
        <div className="mb-3 flex items-center justify-between gap-4">
          <h2 id={titleId} className="text-lg font-medium">
            {text.panelTitle}
          </h2>
          <button
            type="button"
            popoverTarget={LOCATION_PANEL_ID}
            popoverTargetAction="hide"
            className="btn w-11 shrink-0 px-0!"
            aria-label={common.close}
          >
            <X aria-hidden size={18} strokeWidth={1.5} />
          </button>
        </div>
        {/* Erst beim ersten Öffnen, damit nicht jede Seite die Shopliste abfragt. */}
        {opened && <LocationFilters />}
      </div>
    </>
  );
}
