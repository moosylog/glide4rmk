// The combo open in Focus Mode and what can be done to it: add or remove a
// key, change its action or layers, finish, or discard it. Each change is
// written at once, like a key edit. A combo stored once per layer is one
// combo: its first change stores it once, on all its layers, which frees the
// copies' slots. The canvas pill and the combo editor below the keyboard share
// this.

import type { KeyAction } from "../../model/action-types";
import {
  comboAsOne,
  comboIsActions,
  type ComboMatching,
  comboIsEmpty,
  comboLayer,
  comboLayers,
  comboMatching,
  comboNeeds,
  comboTriggerCount,
  comboTwins,
  comboWithLayer,
  comboWithMatching,
  comboWithOutput,
  actionThrough,
  newPositionCombo,
  toggleComboAction,
  toggleComboKey,
  toggleComboLayer,
} from "../../model/combos";
import { emptyCombo } from "../../model/slots";
import { comboTitle, labelAt } from "../../model/behavior-labels";
import { showToast } from "../shared/messages/store";
import { useWorkbench } from "../shared/state";
import { useCapability } from "../shared/use-capabilities";

export function useComboFocus() {
  const { bundle, state, dispatch, io } = useWorkbench();
  const maxKeys = useCapability("combos")?.perSlot ?? 0;
  const index = state.view.selection?.type === "combo" ? state.view.selection.index : null;
  if (index === null) return null;

  const numLayers = bundle.caps.num_layers;
  const stored = state.want.combos[index];
  const inUse = stored !== undefined && !comboIsEmpty(stored);
  const asOne = inUse ? comboAsOne(state.want.combos, index, numLayers, emptyCombo()) : [{ slot: index, combo: newPositionCombo() }];
  const combo = asOne[0].combo;
  const copies = asOne.length - 1;
  /** The change, in this slot; a combo still stored once per layer becomes one combo first. */
  const write = async (next: typeof combo) => {
    if (copies === 0) return io.setSlot("combos", index, next);
    const result = await io.apply("set_combos", { combos: asOne.map((entry) => (entry.slot === index ? { slot: index, combo: next } : entry)) });
    if (result.ok) showToast(`${copies} combo ${copies === 1 ? "slot" : "slots"} freed: this combo is now stored once, on all its layers`);
    return result;
  };
  const close = () => dispatch({ type: "select", selection: null });
  /** The layer the combo's keys are shown on: its own, else the one in view. */
  const layer = comboLayer(combo) ?? state.view.uiLayer;

  return {
    index,
    /** Its name, else C and its slot. */
    title: comboTitle(state.notes.labels, index),
    combo,
    maxKeys,
    keys: comboTriggerCount(combo),
    needs: comboNeeds(combo),
    twins: comboTwins(state.want.combos, index),
    /** The combos with the same keys, as the app names them. */
    twinTitles: comboTwins(state.want.combos, index).map((twin) => comboTitle(state.notes.labels, twin)),
    /** The layers it works on, lowest first; undefined when it works on every layer. */
    layers: comboLayers(combo),
    layer,
    /** Whether the keys are found by their place or by what they do. */
    matching: comboMatching(combo),

    /** The actions that trigger it, when it matches by action; they need not sit on any key. */
    actions: comboIsActions(combo) ? combo.Actions.actions : null,

    toggle(key: { row: number; col: number }, action: KeyAction) {
      const result = toggleComboKey(combo, key, action, maxKeys);
      if (result.ok) return void write(result.combo);
      showToast(
        result.reason === "full"
          ? `Key not added: a combo has at most ${maxKeys} keys`
          : "Key not added: it does nothing on this layer, and this combo matches what keys do",
      );
    },
    /** Add an action picked from the key picker as a trigger, or take it out when it is one. */
    toggleAction(action: KeyAction) {
      if (!comboIsActions(combo)) return;
      const result = toggleComboAction(combo, action, maxKeys);
      if (result.ok) return void write(result.combo);
      showToast(
        result.reason === "full"
          ? `Trigger not added: a combo has at most ${maxKeys} keys`
          : "Trigger not added: an action that does nothing cannot trigger a combo",
      );
    },
    setOutput: (output: KeyAction) => write(comboWithOutput(combo, output)),
    /** Turn one layer on or off; ticking every layer is every layer. */
    toggleLayer: (one: number) => write(toggleComboLayer(combo, one, numLayers, state.view.uiLayer)),
    /** Match the keys by place or by action; the keys carry over by what they do on the layer shown. */
    setMatching(matching: ComboMatching) {
      const cols = bundle.caps.num_cols;
      const next = comboWithMatching(combo, matching, bundle.model.keys, (key) => actionThrough(state.want.layers, layer, key.row * cols + key.col));
      const lost = comboTriggerCount(combo) - comboTriggerCount(next);
      void write(next);
      if (lost > 0) showToast(`${lost} ${lost === 1 ? "key" : "keys"} left out: ${matching === "actions" ? "they do nothing here or repeat another key" : "no single key does that"}`);
    },
    /** Every layer, or only the layer in view. */
    setEveryLayer: (on: boolean) => write(comboWithLayer(combo, on ? undefined : state.view.uiLayer)),

    /** Close Focus Mode. A combo left without keys is removed, so it does not hold a slot unseen. */
    done() {
      if (stored && !comboIsEmpty(stored) && comboTriggerCount(stored) === 0) {
        void io.setSlot("combos", index, emptyCombo());
        showToast("Empty combo removed");
      }
      close();
    },

    /** Remove the combo; the toast can put it back. */
    discard() {
      close();
      if (!inUse) return;
      const before = asOne.map(({ slot }) => ({ slot, combo: state.want.combos[slot], name: labelAt(state.notes.labels, "combos", slot)?.name ?? "" }));
      void io.apply("set_combos", { combos: asOne.map(({ slot }) => ({ slot, combo: emptyCombo() })) });
      showToast("Combo discarded", { action: { label: "Undo", run: () => void io.apply("set_combos", { combos: before }) } });
    },
  };
}

export type ComboFocus = NonNullable<ReturnType<typeof useComboFocus>>;
