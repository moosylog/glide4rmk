// A resizable pane's size, remembered in this browser (panes.tsx has its handle).

import { useCallback, useState } from "react";
import { readSetting, writeSetting } from "./settings";

function stored(key: string): number | null {
  const value = Number(readSetting(key));
  return Number.isFinite(value) && value > 0 ? value : null;
}

/** A pane size in px, kept between `min` and `max` and remembered under `key`. */
export function usePaneSize(key: string, initial: number, min: number, max: number) {
  const clamp = useCallback((value: number) => Math.round(Math.min(max, Math.max(min, value))), [min, max]);
  // Until someone drags it the pane follows `initial`, which may be measured
  // only after the first frame.
  const [chosen, setChosen] = useState(() => stored(key));
  const size = clamp(chosen ?? initial);
  const setSize = useCallback(
    (value: number) => {
      const next = clamp(value);
      setChosen(next);
      writeSetting(key, String(next));
    },
    [clamp, key],
  );
  const reset = useCallback(() => {
    setChosen(null);
    writeSetting(key, "");
  }, [key]);
  return { size, setSize, reset, min, max };
}
