"use client";

import { useSyncExternalStore } from "react";

interface Persisted {
  persist: { hasHydrated: () => boolean; onFinishHydration: (fn: () => void) => () => void };
}

/** True once a persisted zustand store has loaded from storage (false during SSR). */
export function useHydrated(store: Persisted) {
  return useSyncExternalStore(
    (cb) => store.persist.onFinishHydration(cb),
    () => store.persist.hasHydrated(),
    () => false,
  );
}
