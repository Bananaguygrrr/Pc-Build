import { useSyncExternalStore } from "react";

/** Kurze Rückmeldung nach einer Aktion, wenn möglich mit Rückgängig. */
interface Notice {
  text: string;
  undo?: () => void;
}

let current: Notice | null = null;
const listeners = new Set<() => void>();

export function announce(notice: Notice | null) {
  current = notice;
  for (const listener of listeners) listener();
}

/** Räumt eine reine Meldung weg. Eine mit «Rückgängig» bleibt stehen. */
export function dismissInfo() {
  if (current && !current.undo) announce(null);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function useNotice(): Notice | null {
  return useSyncExternalStore(subscribe, () => current, () => null);
}
