// What the Appearance tab and the keyboard share (ADR 0094): whether the
// board shows the keys' colors, pictures and labels, and Paint with its brush,
// as in GLIDE. All of it ends with the workbench (ui/shared/workbench-store.ts);
// Paint also ends with its tab.

import { createWorkbenchStore, useWorkbenchStore } from "../shared/workbench-store";

/** What Paint gives a key: null takes that color off; absent, not chosen yet. */
export interface Brush {
  background?: string | null;
  color?: string | null;
}

interface Appearance {
  hidden: boolean;
  painting: boolean;
  brush: Brush;
}

const store = createWorkbenchStore<Appearance>({ hidden: false, painting: false, brush: {} });
const change = (part: Partial<Appearance>) => store.set({ ...store.get(), ...part });

export const appearanceStore = {
  get: store.get,
  toggleHidden: () => change({ hidden: !store.get().hidden }),
  /** Turning Paint on: what the brush was not given yet comes from the key shown (`own`). */
  togglePaint(own: Brush = {}) {
    const { painting, brush } = store.get();
    if (painting) return change({ painting: false });
    const { background = own.background ?? null, color = own.color ?? null } = brush;
    change({ painting: true, brush: { background, color } });
  },
  stopPainting: () => {
    if (store.get().painting) change({ painting: false });
  },
  /** Every color picked also goes on the brush, whether Paint is on or not. */
  setBrush: (part: Brush) => change({ brush: { ...store.get().brush, ...part } }),
};

export function useAppearance(): Appearance {
  return useWorkbenchStore(store);
}
