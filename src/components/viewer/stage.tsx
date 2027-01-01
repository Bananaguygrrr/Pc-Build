"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useHydrated } from "@/components/shared/use-hydrated";
import type { BuildLine } from "@/domain/compatibility/build";
import type { Category } from "@/domain/types";
import { viewer as text } from "@/i18n/de/viewer";
import type * as Runtime from "@/viewer3d";
import { SideView } from "./side-view";

const VIEWS: Runtime.ViewName[] = ["angle", "side", "front", "top"];

/** `slow`: Grafik nur in Software oder wenig Arbeitsspeicher. */
function detectSupport(): "3d" | "slow" | "unsupported" {
  const canvas = document.createElement("canvas");
  const fast = canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  const context = fast ?? canvas.getContext("webgl2");
  context?.getExtension("WEBGL_lose_context")?.loseContext();
  if (!context) return "unsupported";
  // Nur Chrome nennt den Arbeitsspeicher. Unter 4 GB wird es knapp.
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
  return fast && memory >= 4 ? "3d" : "slow";
}

interface Props {
  lines: BuildLine[];
  gpuVertical: boolean;
  problems: ReadonlySet<Category>;
  label: string;
  /** Zusätzliche Schalter neben den Blickwinkeln. */
  children: React.ReactNode;
}

export function Stage({ lines, gpuVertical, problems, label, children }: Props) {
  const hydrated = useHydrated();
  const support = useMemo(() => (hydrated ? detectSupport() : null), [hydrated]);
  const [forced, setForced] = useState(false);
  const [lost, setLost] = useState(false);
  const [runtime, setRuntime] = useState<typeof Runtime | null>(null);
  const [failed, setFailed] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [caseHidden, setCaseHidden] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const handle = useRef<Runtime.Viewer | null>(null);

  useEffect(() => {
    let active = true;
    import("@/viewer3d").then(
      (module) => active && setRuntime(module),
      () => active && setFailed(true),
    );
    return () => {
      active = false;
    };
  }, []);

  const flat = lost || support === "unsupported" || (support === "slow" && !forced);
  const scene = useMemo(() => runtime?.assemble(lines, { gpuVertical }) ?? null, [runtime, lines, gpuVertical]);
  const three = runtime !== null && support !== null && !flat;

  useEffect(() => {
    if (!three || !runtime || !canvas.current) return;
    handle.current = runtime.createViewer(canvas.current, { onPick: setPicked, onLost: () => setLost(true) });
    return () => {
      handle.current?.dispose();
      handle.current = null;
    };
  }, [three, runtime]);

  useEffect(() => {
    if (scene) handle.current?.show(scene, problems);
  }, [scene, problems, three]);

  useEffect(() => {
    handle.current?.showCase(!caseHidden);
  }, [caseHidden, three]);

  const stillFlat = scene?.userData.stillFlat as Runtime.StillFlat | undefined;
  const sceneNotes = (scene?.userData.notes ?? []) as Runtime.SceneNote[];
  const note = lost ? text.lost : support === "unsupported" ? text.unsupported : flat ? text.slow : null;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {three && (
          <div role="group" aria-label={text.viewsLabel} className="flex flex-wrap gap-1">
            {VIEWS.map((view) => (
              <button key={view} type="button" className="btn" onClick={() => handle.current?.view(view)}>
                {text.views[view]}
              </button>
            ))}
          </div>
        )}
        <div className="ml-auto flex flex-wrap gap-2">
          {three && (
            <button
              type="button"
              aria-pressed={caseHidden}
              className="btn aria-pressed:border-accent aria-pressed:bg-raised"
              onClick={() => setCaseHidden(!caseHidden)}
            >
              {text.hideCase}
            </button>
          )}
          {children}
        </div>
      </div>

      {/* Über dem Bild, sonst sieht man auf dem Handy nach dem Tippen nicht, warum die Karte liegen bleibt. */}
      {stillFlat && <p className="text-sm text-fair">{text.stillFlat[stillFlat]}</p>}
      {sceneNotes.map((key) => (
        <p key={key} className="text-sm text-ink-2">
          {text.notes[key]}
        </p>
      ))}

      <div className="relative h-[60svh] min-h-80 overflow-hidden rounded-panel border border-line bg-surface lg:h-[72svh]">
        {failed ? (
          <p role="alert" className="p-4 text-sm">
            {text.loadFailed}
          </p>
        ) : !runtime || support === null ? (
          <p role="status" className="p-4 text-sm text-ink-3">
            {text.loading}
          </p>
        ) : flat ? (
          scene && <SideView outlines={runtime.sideView(scene)} problems={problems} />
        ) : (
          <canvas ref={canvas} role="img" aria-label={label} className="block size-full" />
        )}
        {three && picked && (
          <p aria-live="polite" className="absolute bottom-2 left-2 max-w-[calc(100%-1rem)] rounded-control border border-line bg-raised px-2 py-1 text-sm">
            {picked}
          </p>
        )}
      </div>

      {note ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-ink-2">{note}</p>
          {support === "slow" && !lost && (
            <button type="button" className="btn" onClick={() => setForced(true)}>
              {text.force}
            </button>
          )}
        </div>
      ) : (
        <p className="text-sm text-ink-3">{text.hint}</p>
      )}
    </div>
  );
}
