// What the Status tab's cards, its left panel and the board share: the card
// last clicked, whether it chose the selected key, and what the next key on
// the board is picked for. Ends with the workbench (ui/shared/workbench-store.ts).

import type { KeyView } from "../../../model/keyboard";
import type { CardId } from "../../../model/lighting/status-match";
import { createWorkbenchStore, useWorkbenchStore } from "../../shared/workbench-store";

/** `assign` and `add`: one key for a card. `rule`: one key for the open rule.
 *  `keys`: a battery's keys, gathered with Select until Done. */
export type PickMode = "assign" | "add" | "rule" | "keys";

export interface StatusCardsState {
  /** The card last clicked, and the layer it was clicked on. */
  card: CardId | null;
  layer: number;
  /** The selected key was chosen by a card, not on the board. */
  byCard: boolean;
  picking: PickMode | null;
  /** The light's settings are to be scrolled into view, where they are below the cards. */
  reveal: boolean;
}

const store = createWorkbenchStore<StatusCardsState>({ card: null, layer: 0, byCard: false, picking: null, reveal: false });
const change = (part: Partial<StatusCardsState>) => store.set({ ...store.get(), ...part });
const takers = new Map<PickMode, (key: KeyView) => void>();

export const statusStore = {
  get: store.get,
  set: change,
  /** Who gets the key picked in `mode`; returns the way to stop. */
  onPick(mode: PickMode, take: (key: KeyView) => void) {
    takers.set(mode, take);
    return () => {
      if (takers.get(mode) === take) takers.delete(mode);
    };
  },
  /** A key pressed on the board; true when a pick took it, so it does no more. */
  press(key: KeyView): boolean {
    const { picking } = store.get();
    if (!picking || picking === "keys") {
      change({ byCard: false });
      return false;
    }
    takers.get(picking)?.(key);
    return true;
  },
};

export const useStatusStore = () => useWorkbenchStore(store);
