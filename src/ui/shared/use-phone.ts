// Whether the window is phone-narrow (below Tailwind's `sm`) or narrower than
// `lg`. For the few places where such a window gets other controls, not only
// another layout.

import { useCallback, useSyncExternalStore } from "react";

const PHONE = "(max-width: 639px)";
const BELOW_LG = "(max-width: 1023px)";

const media = (query: string) => (typeof window === "undefined" ? undefined : window.matchMedia?.(query));

function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (listener: () => void) => {
      const list = media(query);
      list?.addEventListener("change", listener);
      return () => list?.removeEventListener("change", listener);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => media(query)?.matches === true, () => false);
}

export const usePhone = (): boolean => useMediaQuery(PHONE);

/** Below Tailwind's `lg`, where the panels under the board stack and the page scrolls. */
export const useNarrow = (): boolean => useMediaQuery(BELOW_LG);

/** Whether the main pointer is a finger (no matchMedia, as in tests: a mouse). */
export function touchScreen(): boolean {
  return typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches === true;
}

/** Whether focusing a search box is wanted: not where it would raise an on-screen keyboard. */
export function hasDesktopInput(): boolean {
  return !touchScreen() && media(PHONE)?.matches !== true;
}
