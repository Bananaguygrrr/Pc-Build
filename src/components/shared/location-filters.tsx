"use client";

import { LocationForm } from "@/components/location/location-form";
import { updateSettings, useSettings } from "@/components/settings";
import type { OfferFilters } from "@/domain/types";
import { part } from "@/i18n/de/part";

const DISTANCES_KM = [5, 10, 25, 50];

function change(filters: Partial<OfferFilters>) {
  updateSettings((current) => ({ filters: { ...current.filters, ...filters } }));
}

/** Standort und Angebotsfilter. Gelten im Builder und auf den Teilseiten. */
export function LocationFilters() {
  const { filters, location } = useSettings();
  return (
    <div className="space-y-3">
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
      {!location && <p className="text-xs text-ink-3">{part.pickupNeedsLocation}</p>}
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
  );
}
