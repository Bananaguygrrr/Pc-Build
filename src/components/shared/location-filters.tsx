"use client";

import { SlidersHorizontal, X } from "lucide-react";
import { useId } from "react";
import { LocationForm } from "@/components/location/location-form";
import { updateSettings, useSettings } from "@/components/settings";
import type { OfferFilters } from "@/domain/types";
import { common } from "@/i18n/de";
import { part } from "@/i18n/de/part";

const DISTANCES_KM = [5, 10, 25, 50];

function change(filters: Partial<OfferFilters>) {
  updateSettings((current) => ({ filters: { ...current.filters, ...filters } }));
}

/**
 * Standort und Angebotsfilter. Gelten im Builder und auf den Teilseiten.
 * Auf schmalen Bildschirmen als Blatt von unten, sonst direkt in der Seite.
 */
export function LocationFilters() {
  const { filters, location } = useSettings();
  const id = useId();
  return (
    <>
      <button type="button" popoverTarget={id} className="btn w-full lg:hidden">
        <SlidersHorizontal aria-hidden size={16} strokeWidth={1.5} />
        {part.filtersHeading}
      </button>
      <div
        id={id}
        popover="auto"
        aria-label={part.filtersHeading}
        role="group"
        className="fixed inset-x-0 top-auto bottom-0 m-0 max-h-[85dvh] w-full max-w-none space-y-3 overflow-y-auto rounded-t-panel border border-line-strong bg-surface p-4 text-ink backdrop:bg-black/60 lg:static lg:block lg:max-h-none lg:w-auto lg:overflow-visible lg:border-0 lg:bg-transparent lg:p-0"
      >
        <div className="flex justify-end lg:hidden">
          <button type="button" popoverTarget={id} popoverTargetAction="hide" className="btn w-11 px-0!" aria-label={common.close}>
            <X aria-hidden size={16} strokeWidth={1.5} />
          </button>
        </div>
        <LocationForm />
      <label className="block text-sm">
        <span className="text-ink-2">{part.pickupWithin}</span>
        <select
          className="field mt-1"
          value={filters.pickupWithinKm ?? ""}
          disabled={!location}
          onChange={(event) => {
            const km = event.target.value ? Number(event.target.value) : null;
            change({ pickupWithinKm: km, ...(km && { deliveryOnly: false }) });
          }}
        >
          <option value="">{part.anyDistance}</option>
          {DISTANCES_KM.map((km) => (
            <option key={km} value={km}>
              {part.km(km)}
            </option>
          ))}
        </select>
      </label>
      <p className="text-xs text-ink-3">{location ? part.pickupNotChecked : part.pickupNeedsLocation}</p>
      <div>
        <label className="flex min-h-11 items-center gap-3 text-sm">
          <input
            type="checkbox"
            className="size-5 accent-accent"
            checked={filters.deliveryOnly}
            onChange={(event) =>
              change({ deliveryOnly: event.target.checked, ...(event.target.checked && { pickupWithinKm: null }) })
            }
          />
          {part.filterDeliveryOnly}
        </label>
        <label className="flex min-h-11 items-center gap-3 text-sm">
          <input
            type="checkbox"
            className="size-5 accent-accent"
            checked={filters.domesticOnly}
            onChange={(event) => change({ domesticOnly: event.target.checked })}
          />
          {part.filterDomestic}
        </label>
      </div>
      </div>
    </>
  );
}
