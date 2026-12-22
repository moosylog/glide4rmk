// While the key editor's Key lighting tab is open the canvas shows the real board
// under its lights (GLIDE's lit view), as it does under the board's Lights
// switch. With Paint on, clicking or dragging over
// keys gives them the tab's light; with Select on, it selects them, so one
// choice in the tab reaches them all. While trying out, the tab, Paint and
// the selection give keys try-out lights (useTryOut.ts); trying out outlasts
// the tab, as the lights it put on the keyboard do, but not the workbench
// (ui/workbench-store.ts). The tab and the canvas share this.

import type { KeyLight } from "../../model/lighting/key-light";
import type { PreviewCondition } from "../../model/lighting/preview-conditions";
import type { Unapplied } from "../../workbench/lights-shown";
import { createWorkbenchStore, useWorkbenchStore } from "../workbench-store";

export interface LightView {
  open: boolean;
  /** The light Paint gives keys; null while Paint is off. */
  brush: KeyLight | null;
  /** Select is on: a press or a drag over keys adds them to the selection, or
   *  removes them when it starts on a selected key. Never on with Paint. */
  selecting: boolean;
  /** Trying out: lights go on the keyboard at once and are never stored. */
  tryingOut: boolean;
  /** How long each try-out light stays on; null until it is cleared or the keyboard restarts. */
  lifetimeMs: number | null;
  /** The board's Keys | Lights switch is on Lights: it shows what the keyboard shows. */
  board: boolean;
  /** Under Lights, the keyboard as it is now rather than with your changes. */
  onKeyboard: boolean;
  /** Conditions pretended on the Lights board ("Preview: Battery low"). */
  preview: ReadonlySet<PreviewCondition>;
  /** What the Lights panel has picked and not applied yet. */
  unapplied: Unapplied;
}

const CLOSED: LightView = {
  open: false,
  brush: null,
  selecting: false,
  tryingOut: false,
  lifetimeMs: null,
  board: false,
  onKeyboard: false,
  preview: new Set(),
  unapplied: {},
};
/** Ends with the workbench: the next keyboard starts closed, with trying out off. */
const store = createWorkbenchStore(CLOSED);
const change = (part: Partial<LightView>) => store.set({ ...store.get(), ...part });

export const lightView = {
  get: store.get,
  subscribe: store.subscribe,
  /** Leaving the tab closes the lit view and stops painting and selecting. */
  setOpen: (open: boolean) => {
    const view = store.get();
    const { tryingOut, lifetimeMs, board, onKeyboard, preview } = view;
    store.set(open ? { ...view, open } : { ...CLOSED, tryingOut, lifetimeMs, board, onKeyboard, preview });
  },
  setBoard: (board: boolean) => change({ board }),
  setOnKeyboard: (onKeyboard: boolean) => change({ onKeyboard }),
  togglePreview: (condition: PreviewCondition) => {
    const preview = new Set(store.get().preview);
    if (!preview.delete(condition)) preview.add(condition);
    change({ preview });
  },
  setUnapplied: (part: Unapplied) => change({ unapplied: { ...store.get().unapplied, ...part } }),
  setTryingOut: (tryingOut: boolean) => change({ tryingOut }),
  setLifetime: (lifetimeMs: number | null) => change({ lifetimeMs }),
  setBrush: (brush: KeyLight | null) => change({ brush, selecting: brush ? false : store.get().selecting }),
  setSelecting: (selecting: boolean) => change({ selecting, brush: selecting ? null : store.get().brush }),
};

export function useLightView(): LightView {
  return useWorkbenchStore(store);
}
