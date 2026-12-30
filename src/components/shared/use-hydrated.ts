import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** `false` beim Server-Rendering, danach `true`. Erst dann ist der gespeicherte Build bekannt. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
