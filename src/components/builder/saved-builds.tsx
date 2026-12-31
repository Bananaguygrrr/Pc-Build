import { useState, type FormEvent } from "react";
import {
  MAX_SAVED_BUILDS,
  addSavedBuild,
  restoreSavedBuild,
  updateSettings,
  useSettings,
  type SavedBuild,
} from "@/components/settings";
import type { BuildItem } from "@/domain/types";
import { builder } from "@/i18n/de/builder";
import { formatDay } from "@/i18n/format";
import { focusLater } from "./focus";
import { UndoNotice } from "./undo-notice";

interface Props {
  /** Der aktuelle Build, leer im leeren Zustand. */
  current: BuildItem[];
  onLoad: (build: SavedBuild) => void;
}

const day = (iso: string) => (Number.isNaN(Date.parse(iso)) ? "" : formatDay(iso));

/** Mehrere Builds, nur in diesem Browser gespeichert. */
export function SavedBuilds({ current, onLoad }: Props) {
  const { saved } = useSettings();
  const [name, setName] = useState("");
  const [status, setStatus] = useState("");
  const [deleted, setDeleted] = useState<{ build: SavedBuild; index: number } | null>(null);
  if (saved.length === 0 && current.length === 0 && !deleted) return null;

  let number = 1;
  while (saved.some((build) => build.name === builder.defaultName(number))) number++;
  const fallback = builder.defaultName(number);
  const target = name.trim() || fallback;
  const exists = saved.some((build) => build.name === target);
  const full = !exists && saved.length >= MAX_SAVED_BUILDS;

  function save(event: FormEvent) {
    event.preventDefault();
    const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    const next = addSavedBuild(saved, { id, name: target, items: current, savedAt: new Date().toISOString() });
    if (!next) return;
    updateSettings(() => ({ saved: next }));
    setName("");
    setDeleted(null);
    setStatus(builder.savedAs(target));
  }

  function remove(build: SavedBuild) {
    setDeleted({ build, index: saved.indexOf(build) });
    setStatus("");
    updateSettings((settings) => ({ saved: settings.saved.filter((other) => other.id !== build.id) }));
  }

  const closeNotice = () => {
    setDeleted(null);
    focusLater("saved-title");
  };

  return (
    <section aria-labelledby="saved-title" className="space-y-3">
      <div>
        <h2 id="saved-title" tabIndex={-1} className="scroll-mt-4 text-lg font-medium">
          {builder.savedHeading}
        </h2>
        <p className="text-sm text-ink-3">{builder.savedHint}</p>
      </div>
      {current.length > 0 && (
        <form onSubmit={save} className="flex flex-wrap items-end gap-2">
          <label className="min-w-0 flex-[1_1_12rem] text-sm text-ink-2 sm:max-w-sm">
            {builder.saveName}
            <input
              id="build-name"
              className="field mt-1 scroll-mt-4"
              maxLength={60}
              placeholder={fallback}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setStatus("");
              }}
            />
          </label>
          <button type="submit" className="btn" disabled={full}>
            {exists ? builder.overwrite : builder.save}
          </button>
        </form>
      )}
      {current.length > 0 && full && <p className="text-sm text-fair">{builder.savedFull(MAX_SAVED_BUILDS)}</p>}
      <p role="status" className="text-sm text-ink-2 empty:hidden">
        {status}
      </p>
      {deleted && (
        <UndoNotice
          key={deleted.build.id}
          message={builder.deleted(deleted.build.name)}
          focus
          onUndo={() => {
            updateSettings((settings) => ({ saved: restoreSavedBuild(settings.saved, deleted.build, deleted.index) }));
            closeNotice();
          }}
          onDismiss={closeNotice}
        />
      )}
      {saved.length > 0 && (
        <ul className="divide-y divide-line border-y border-line">
          {saved.map((build) => (
            <li key={build.id} className="flex items-center gap-2 py-2">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{build.name}</p>
                <p className="text-xs text-ink-3">
                  {builder.savedMeta(
                    build.items.reduce((sum, item) => sum + item.quantity, 0),
                    day(build.savedAt),
                  )}
                </p>
              </div>
              <button
                type="button"
                className="btn"
                aria-label={builder.loadNamed(build.name)}
                onClick={() => onLoad(build)}
              >
                {builder.load}
              </button>
              <button
                type="button"
                className="btn"
                aria-label={builder.deleteNamed(build.name)}
                onClick={() => remove(build)}
              >
                {builder.deleteBuild}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
