"use client";

import { CircleAlert, LocateFixed, MapPin } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { updateSettings, useSettings } from "@/components/settings";
import { distanceKm, findByZip, nearestPostalCode, normalizeZip } from "@/domain/location";
import type { PostalCode, UserLocation } from "@/domain/types";
import { locationText as text } from "@/i18n/de/location";

/** Weiter weg vom nächsten PLZ-Mittelpunkt gilt ein Standort als ausserhalb der Schweiz. */
const MAX_DISTANCE_TO_ZIP_KM = 20;

let postalCodes: Promise<PostalCode[]> | null = null;

function loadPostalCodes(): Promise<PostalCode[]> {
  postalCodes ??= fetch("/api/postal-codes")
    .then((response) => {
      if (!response.ok) throw new Error(String(response.status));
      return response.json() as Promise<PostalCode[]>;
    })
    .catch((error: unknown) => {
      postalCodes = null;
      throw error;
    });
  return postalCodes;
}

function currentPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      timeout: 10_000,
      maximumAge: 300_000,
    });
  });
}

export function LocationForm() {
  const { location } = useSettings();
  const [mode, setMode] = useState<"initial" | "editing" | "saved">("initial");
  const [zip, setZip] = useState("");
  const [choices, setChoices] = useState<PostalCode[]>([]);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<{ message: string; field: boolean } | null>(null);
  const id = useId();

  function save(next: UserLocation | null) {
    updateSettings(() => ({ location: next }));
    setMode(next ? "saved" : "editing");
    setZip("");
    setChoices([]);
    setError(null);
  }

  function fail(message: string, field = false) {
    setError({ message, field });
  }

  function start(message: string) {
    setPending(message);
    setChoices([]);
    setError(null);
  }

  async function submitZip(event: FormEvent) {
    event.preventDefault();
    const wanted = normalizeZip(zip);
    if (!wanted) return fail(text.errors.invalidZip, true);
    start(text.loading);
    try {
      const matches = findByZip(await loadPostalCodes(), wanted);
      const [first] = matches;
      if (!first) fail(text.errors.unknownZip(wanted), true);
      else if (matches.length === 1) save(first);
      else setChoices(matches);
    } catch {
      fail(text.errors.loadFailed);
    } finally {
      setPending(null);
    }
  }

  async function locate() {
    if (!("geolocation" in navigator)) return fail(text.errors.unavailable);
    start(text.locating);
    try {
      const position = await currentPosition().catch((reason: GeolocationPositionError) => {
        fail(
          reason.code === reason.PERMISSION_DENIED ? text.errors.denied : text.errors.unavailable,
        );
        return null;
      });
      if (!position) return;
      const { latitude: lat, longitude: lon } = position.coords;
      const codes = await loadPostalCodes();
      const closest = nearestPostalCode(codes, lat, lon);
      // Gespeichert wird der PLZ-Mittelpunkt, nie die Position aus dem Browser.
      if (closest && distanceKm({ lat, lon }, closest) <= MAX_DISTANCE_TO_ZIP_KM) save(closest);
      else fail(text.errors.abroad);
    } catch {
      fail(text.errors.loadFailed);
    } finally {
      setPending(null);
    }
  }

  return (
    <section aria-labelledby={`${id}-title`} className="flex flex-col gap-3">
      <h2 id={`${id}-title`} className="text-sm font-medium">
        {text.title}
      </h2>

      {location && mode !== "editing" ? (
        <div className="flex flex-wrap items-center gap-2">
          <p className="mr-auto flex items-center gap-2">
            <MapPin size={16} strokeWidth={1.5} className="shrink-0 text-ink-3" aria-hidden />
            {location.zip} {location.city}
          </p>
          <button
            type="button"
            className="btn"
            autoFocus={mode === "saved"}
            onClick={() => setMode("editing")}
          >
            {text.change}
          </button>
          <button type="button" className="btn" onClick={() => save(null)}>
            {text.remove}
          </button>
        </div>
      ) : (
        <>
          <form onSubmit={submitZip} noValidate className="flex items-end gap-2">
            <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm text-ink-2">
              {text.zipLabel}
              <input
                className="field"
                inputMode="numeric"
                autoComplete="postal-code"
                maxLength={7}
                autoFocus={mode === "editing"}
                value={zip}
                onChange={(event) => {
                  setZip(event.target.value);
                  setChoices([]);
                  setError(null);
                }}
                aria-invalid={error?.field ?? false}
                aria-describedby={error ? `${id}-error` : `${id}-hint`}
              />
            </label>
            <button type="submit" className="btn btn-primary" disabled={pending !== null}>
              {text.submit}
            </button>
          </form>

          {choices.length > 0 && (
            <div role="group" aria-labelledby={`${id}-choose`} className="flex flex-col gap-2">
              <p id={`${id}-choose`} className="text-sm text-ink-2">
                {text.chooseCity(choices[0]!.zip)}
              </p>
              <ul className="flex max-h-60 flex-col gap-1 overflow-y-auto p-1">
                {choices.map((choice) => (
                  <li key={choice.city}>
                    <button
                      type="button"
                      className="btn w-full justify-start!"
                      onClick={() => save(choice)}
                    >
                      {choice.city}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn" onClick={locate} disabled={pending !== null}>
              <LocateFixed size={16} strokeWidth={1.5} aria-hidden />
              {text.useMyLocation}
            </button>
            {location && (
              <button type="button" className="btn" onClick={() => save(location)}>
                {text.cancel}
              </button>
            )}
          </div>

          <p role="status" className="text-sm text-ink-2 empty:hidden">
            {pending}
          </p>
          {error && (
            <p id={`${id}-error`} role="alert" className="flex items-start gap-2 text-sm text-high">
              <CircleAlert size={16} strokeWidth={1.5} className="mt-0.5 shrink-0" aria-hidden />
              {error.message}
            </p>
          )}
          <p id={`${id}-hint`} className="text-sm text-ink-3">
            {text.hint}
          </p>
        </>
      )}
    </section>
  );
}
