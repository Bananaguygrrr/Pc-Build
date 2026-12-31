"use client";

import Link from "next/link";
import { useMemo } from "react";
import { OverallStatus } from "@/components/builder/compat-panel";
import { normalizeBuild, withParts } from "@/components/builder/items";
import { updateSettings, useSettings } from "@/components/settings";
import { partName } from "@/components/shared/specs";
import { CheckMessage } from "@/components/shared/status";
import { useHydrated } from "@/components/shared/use-hydrated";
import { useCatalog } from "@/components/use-catalog";
import { checkCompatibility } from "@/domain/compatibility";
import type { BuildItem, Part } from "@/domain/types";
import { categoryNames } from "@/i18n/de";
import { catalog as catalogTexts } from "@/i18n/de/catalog";
import { viewer as text } from "@/i18n/de/viewer";
import { Stage } from "./stage";

/** Bei diesen Teilen steht die Grösse im Modell, fehlt sie, wird sie geschätzt. */
const SIZED = new Set(["cooler", "gpu", "psu", "case", "fan"]);

export function BuildViewer({ shared }: { shared: BuildItem[] | null }) {
  const settings = useSettings();
  const hydrated = useHydrated();
  const stored = shared ?? settings.items;
  const catalog = useCatalog({ slugs: hydrated ? stored.map((item) => item.slug) : [] });
  const lines = useMemo(() => {
    const parts = new Map<string, Part>(catalog.entries.map(({ part }) => [part.slug, part]));
    return withParts(shared ? normalizeBuild(shared, parts) : stored, parts);
  }, [shared, stored, catalog.entries]);
  const { gpuVertical } = settings;
  const checks = useMemo(() => checkCompatibility(lines, { gpuVertical }), [lines, gpuVertical]);
  const problems = useMemo(
    () => new Set(checks.filter((check) => check.status === "incompatible").flatMap((check) => check.categories.slice(0, 1))),
    [checks],
  );

  const has = (category: Part["category"]) => lines.some(({ part }) => part.category === category);
  const names = lines.map(({ part }) => partName(part)).join(", ");
  const guessed = lines.filter(({ part }) => SIZED.has(part.category) && Object.values(part.dimensions).includes(null));
  const notes = checks.filter((check) => check.status !== "compatible");

  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl leading-tight font-medium sm:text-3xl">{text.title}</h1>
        <Link href="/" className="link text-sm">
          {text.toBuilder}
        </Link>
      </div>
      {shared && <p className="mt-2 text-sm text-ink-2">{text.shared}</p>}

      {hydrated && stored.length === 0 ? (
        <p className="mt-6 text-ink-2">{text.empty}</p>
      ) : catalog.failed ? (
        <div role="alert" className="mt-6 space-y-3 rounded-panel border border-line bg-surface p-4">
          <p className="text-sm">{catalogTexts.loadFailed}</p>
          <button type="button" className="btn" onClick={catalog.retry}>
            {catalogTexts.retry}
          </button>
        </div>
      ) : !hydrated || catalog.loading ? (
        <p role="status" className="mt-6 text-sm text-ink-3">
          {catalogTexts.loading}
        </p>
      ) : (
        <div className="mt-4 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
          <Stage lines={lines} gpuVertical={gpuVertical} problems={problems} label={text.canvasLabel(names)}>
            {has("gpu") && has("case") && (
              <button
                type="button"
                aria-pressed={gpuVertical}
                className="btn aria-pressed:border-accent aria-pressed:bg-raised"
                onClick={() => updateSettings((current) => ({ gpuVertical: !current.gpuVertical }))}
              >
                {text.gpuVertical}
              </button>
            )}
          </Stage>

          <div className="space-y-6">
            <section aria-labelledby="checks-title" className="space-y-3">
              <h2 id="checks-title" className="text-lg font-medium">
                {text.checksTitle}
              </h2>
              <OverallStatus checks={checks} />
              <ul className="space-y-2">
                {notes.map((check) => (
                  <li key={check.id}>
                    <CheckMessage status={check.status} message={check.message} fix={check.fix} />
                  </li>
                ))}
              </ul>
            </section>
            <section aria-labelledby="model-parts-title" className="space-y-2">
              <h2 id="model-parts-title" className="text-lg font-medium">
                {text.partsTitle}
              </h2>
              <ul className="divide-y divide-line text-sm">
                {lines.map(({ part, quantity }) => (
                  <li key={part.slug} className="py-2">
                    <span className="block text-ink-3">{categoryNames[part.category]}</span>
                    {quantity > 1 && `${quantity} × `}
                    <Link href={`/teil/${part.slug}`} className="underline-offset-3 hover:underline">
                      {partName(part)}
                    </Link>
                    {part.specsSource === null && <span className="block text-ink-3">{text.unverified}</span>}
                  </li>
                ))}
              </ul>
              <p className="text-sm text-ink-3">{text.estimated}</p>
              {guessed.length > 0 && (
                <p className="text-sm text-ink-3">{text.guessed(guessed.map(({ part }) => partName(part)).join(", "))}</p>
              )}
            </section>
          </div>
        </div>
      )}
    </>
  );
}
