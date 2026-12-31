import { useState } from "react";
import { updateSettings } from "@/components/settings";
import type { BuildItem, Category } from "@/domain/types";
import { focusLater } from "./focus";
import { sameBuild } from "./items";
import { UndoNotice } from "./undo-notice";

/** Wo die Rückgängig-Meldung steht: bei einer Kategorie, über der Liste oder bei den Tauschvorschlägen. */
export type Place = Category | "build" | "swaps";

interface Undo {
  id: number;
  place: Place;
  message: string;
  before: BuildItem[];
  after: BuildItem[];
  focus: boolean;
}

const headingOf = (place: Place) =>
  place === "build" ? "parts-title" : place === "swaps" ? "swaps-title" : `slot-${place}`;

/** Ändert den Build. Mit `notice` lässt sich die Änderung rückgängig machen. */
export function useBuildUndo(items: BuildItem[]) {
  const [undo, setUndo] = useState<Undo | null>(null);

  function change(next: BuildItem[], notice?: Pick<Undo, "place" | "message" | "focus">) {
    updateSettings(() => ({ items: next }));
    // Die neue Nummer setzt die Meldung neu auf, damit sie den Fokus bekommt.
    setUndo((current) => (notice ? { ...notice, id: (current?.id ?? 0) + 1, before: items, after: next } : null));
  }

  function notice(place: Place) {
    if (undo?.place !== place || !sameBuild(items, undo.after)) return null;
    const close = () => {
      setUndo(null);
      focusLater(headingOf(place));
    };
    return (
      <UndoNotice
        key={undo.id}
        message={undo.message}
        focus={undo.focus}
        onUndo={() => {
          updateSettings(() => ({ items: undo.before }));
          close();
        }}
        onDismiss={close}
      />
    );
  }

  return { change, notice };
}
