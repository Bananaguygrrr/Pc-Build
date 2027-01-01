"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { OverallStatus } from "@/components/builder/compat-panel";
import { normalizeBuild, withParts } from "@/components/builder/items";
import { updateSettings, useSettings } from "@/components/settings";
import { partName } from "@/components/shared/specs";
import { CheckMessage } from "@/components/shared/status";
import { useHydrated } from "@/components/shared/use-hydrated";
import { useCatalog } from "@/components/use-catalog";
import { checkCompatibility } from "@/domain/compatibility";
import type { BuildItem, CheckResult, Part } from "@/domain/types";
import { categoryNames } from "@/i18n/de";
import { catalog as catalogTexts } from "@/i18n/de/catalog";
import { builder as builderTexts } from "@/i18n/de/builder";
import { viewer as text } from "@/i18n/de/viewer";
import { Stage } from "./stage";

const DIMENSIONS = new Set(["lengthMm", "widthMm", "heightMm"]);

/** Ein Mass fehlt und ist geschätzt. Die Höhe von Mainboard und Prozessor ist immer vereinfacht. */
const hasGuessedSize = ({ category, dimensions: { lengthMm, widthMm, heightMm } }: Part) =>
  [lengthMm, widthMm, category === "motherboard" || category === "cpu" ? 0 : heightMm].includes(null);

const hasUncheckedSize = (part: Part) =>
  part.specsSource === null || part.specsUnverified.some((key) => DIMENSIONS.has(key));

/**
 * Rot wird, was nicht passt, und die Karte, die in den Radiator vorne ragt. Andere Warnungen betreffen Aufbauten
 * wie Festplattenschlitten, die das Bild nicht zeigt.
 */
const isRed = ({ id, status }: CheckResult) => status === "incompatible" || (id === "gpu-length" && status === "warning");

interface Props {
  shared: BuildItem[] | null;
  /** Im geteilten Link steht die Grafikkarte hochkant. */
  sharedVertical: boolean;
  /** Die Adresse enthält einen Build, der sich nicht lesen lässt. */
  invalidLink: boolean;
}

export function BuildViewer({ shared, sharedVertical, invalidLink }: Props) {
  const settings = useSettings();
  const hydrated = useHydrated();
  const stored = shared ?? settings.items;
  const catalog = useCatalog({ slugs: hydrated ? stored.map((item) => item.slug) : [] });
  const lines = useMemo(() => {
    const parts = new Map<string, Part>(catalog.entries.map(({ part }) => [part.slug, part]));
    return withParts(shared ? normalizeBuild(shared, parts) : stored, parts);
  }, [shared, stored, catalog.entries]);
  // Ein geteilter Build ändert die eigenen Einstellungen nicht.
  const [linkVertical, setLinkVertical] = useState(sharedVertical);
  const gpuVertical = shared ? linkVertical : settings.gpuVertical;
  const toggleVertical = () =>
    shared ? setLinkVertical(!linkVertical) : updateSettings((current) => ({ gpuVertical: !current.gpuVertical }));
  const checks = useMemo(() => checkCompatibility(lines, { gpuVertical }), [lines, gpuVertical]);
  const problems = useMemo(
    () => new Set(checks.filter(isRed).flatMap((check) => check.categories.slice(0, 1))),
    [checks],
  );

  const has = (category: Part["category"]) => lines.some(({ part }) => part.category === category);
  // Ohne bekannte Halterung gibt es keinen Platz, an dem die Karte hochkant gezeichnet werden könnte.
  const pcCase = lines.find(({ part }) => part.category === "case")?.part;
  const stillFlat =
    gpuVertical && has("gpu") && pcCase?.category === "case" && [null, "none"].includes(pcCase.specs.verticalGpu);
  const names = lines.map(({ part }) => partName(part)).join(", ");
  const guessed = lines.filter(({ part }) => hasGuessedSize(part));
  const gone = (shared ?? []).filter(({ slug }) => !catalog.entries.some(({ part }) => part.slug === slug)).length;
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
      {invalidLink && <p className="mt-2 text-sm text-fair">{builderTexts.sharedInvalid}</p>}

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
      ) : shared && lines.length === 0 ? (
        <p className="mt-6 text-fair">{builderTexts.sharedNothing}</p>
      ) : (
        <div className="mt-4 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
          <div className="min-w-0 space-y-2">
            <Stage lines={lines} gpuVertical={gpuVertical} problems={problems} label={text.canvasLabel(names)}>
              {has("gpu") && has("case") && (
                <button
                  type="button"
                  aria-pressed={gpuVertical}
                  className="btn aria-pressed:border-accent aria-pressed:bg-raised"
                  onClick={toggleVertical}
                >
                  {text.gpuVertical}
                </button>
              )}
            </Stage>
            {stillFlat && <p className="text-sm text-fair">{text.verticalNotShown}</p>}
          </div>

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
                    {hasUncheckedSize(part) && <span className="block text-ink-3">{text.unverified}</span>}
                  </li>
                ))}
              </ul>
              <p className="text-sm text-ink-3">{text.estimated}</p>
              {gone > 0 && <p className="text-sm text-fair">{builderTexts.sharedUnknownParts(gone)}</p>}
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
