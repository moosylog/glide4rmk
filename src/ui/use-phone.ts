// Whether the window is phone-narrow (below Tailwind's `sm`). For the few
// places where a phone gets other controls, not only another layout.

import { useSyncExternalStore } from "react";

const QUERY = "(max-width: 639px)";

const media = () => (typeof window === "undefined" ? undefined : window.matchMedia?.(QUERY));

function subscribe(listener: () => void): () => void {
  const list = media();
  list?.addEventListener("change", listener);
  return () => list?.removeEventListener("change", listener);
}

export function usePhone(): boolean {
  return useSyncExternalStore(subscribe, () => media()?.matches === true, () => false);
}
