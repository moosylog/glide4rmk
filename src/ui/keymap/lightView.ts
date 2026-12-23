// What the Lights board and panel share. With Paint on, clicking or dragging
// over keys gives them the panel's light; with Select on, it selects them, so
// one choice in the panel reaches them all. Paint and the selection end with the panel; the view ends with the workbench
// (ui/workbench-store.ts).

import type { KeyLight } from "../../model/lighting/key-light";
import type { Unapplied } from "../../workbench/lights-shown";
import type { LightsTab } from "../../workbench/properties-tabs";
import { isKeyTab, type EditorTab, type KeyTab } from "./editorTabs";
import { createWorkbenchStore, useWorkbenchStore } from "../workbench-store";

export interface LightView {
  open: boolean;
  /** The light Paint gives keys; null while Paint is off. */
  brush: KeyLight | null;
  /** Select is on: a press or a drag over keys adds them to the selection, or
   *  removes them when it starts on a selected key. Never on with Paint. */
  selecting: boolean;
  /** A light tab is open: the board shows its lights. */
  board: boolean;
  /** What a slider of the Lights panel shows while it is dragged, before it is stored. */
  unapplied: Unapplied;
  /** The light tab open, or last open. */
  tab: LightsTab;
  /** The key editor's tab. */
  keyTab: KeyTab;
  /** A click on a key tab left the light tabs: the key editor keeps that tab. */
  chosen: boolean;
}

const CLOSED: LightView = {
  open: false,
  brush: null,
  selecting: false,
  board: false,
  unapplied: {},
  tab: "all",
  keyTab: "pick",
  chosen: false,
};
/** Ends with the workbench: the next keyboard starts closed, with trying out off. */
const store = createWorkbenchStore(CLOSED);
const change = (part: Partial<LightView>) => store.set({ ...store.get(), ...part });

export const lightView = {
  get: store.get,
  subscribe: store.subscribe,
  /** Leaving the panel closes the lit view and stops painting and selecting. */
  setOpen: (open: boolean) => {
    const view = store.get();
    const { board, tab, keyTab, chosen } = view;
    store.set(open ? { ...view, open } : { ...CLOSED, board, tab, keyTab, chosen });
  },
  setBoard: (board: boolean) => change({ board }),
  setUnapplied: (part: Unapplied) => change({ unapplied: { ...store.get().unapplied, ...part } }),
  setTab: (tab: LightsTab) => change({ tab }),
  /** A click on a tab of the row: the board follows it. */
  choose: (next: EditorTab) => {
    const { board, brush } = store.get();
    if (isKeyTab(next)) return change({ board: false, keyTab: next, chosen: board });
    // Paint keeps to its tab: a status light is painted on Status lights, a color on Light colors.
    const status = brush !== null && brush.kind !== "color" && brush.kind !== "off" && brush.kind !== "below";
    const kept = brush !== null && next !== "all" && status !== (next === "status") ? null : brush;
    change({ board: true, tab: next, brush: kept, chosen: false });
  },
  setKeyTab: (keyTab: KeyTab) => change({ keyTab }),
  clearChosen: () => change({ chosen: false }),
  setBrush: (brush: KeyLight | null) => change({ brush, selecting: brush ? false : store.get().selecting }),
  setSelecting: (selecting: boolean) => change({ selecting, brush: selecting ? null : store.get().brush }),
};

export function useLightView(): LightView {
  return useWorkbenchStore(store);
}
