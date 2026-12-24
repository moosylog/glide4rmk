// What the Status tab knows and does on the layer shown: each card's keys, the
// card being edited, and putting a light on keys, giving it another key,
// changing it and removing it. Every change is one Undo step
// (set_status_lights); nothing here changes the layer shown.

import { useMemo } from "react";
import type { KeyView } from "../../../model/keyboard";
import { keyPlaceName } from "../../../model/key-address";
import { ledsOf, selectedKeys } from "../../../model/key-selection";
import type { Rules } from "../../../model/lighting/rules";
import {
  batteryBarOf,
  cardsOnLayer,
  replacedBy,
  withBatteryBar,
  withCardKeys,
  withoutCard,
} from "../../../model/lighting/status-cards";
import { cardKind, keyCards, matchRule, type CardId } from "../../../model/lighting/status-match";
import { MAX_BAR_SEGMENTS, MIN_BAR_SEGMENTS, type BarStyle } from "../../../model/lighting/status-presets";
import { layerMetadataOf } from "../../../workbench/wanted";
import { lightView } from "../lightView";
import { useKeyLights } from "../useKeyLights";
import { layerName } from "../../shared/layer-names";
import { showToast } from "../../shared/messages/store";
import { useWorkbench } from "../../shared/state";
import { useTerms } from "../../shared/terms";
import { cardName } from "./cardNames";
import { statusStore, useStatusStore, type PickMode } from "./statusStore";

/** Whether a battery can be shown on this many keys: one level light, or a bar. */
export const batteryFits = (keys: number) => keys === 1 || (keys >= MIN_BAR_SEGMENTS && keys <= MAX_BAR_SEGMENTS);

export function useStatusCards() {
  const { bundle, state, dispatch, io } = useWorkbench();
  const term = useTerms();
  const lights = useKeyLights();
  const store = useStatusStore();
  const layer = state.view.uiLayer;
  const rules = state.want.runtimeConditionalScenes;
  const keys = bundle.model.keys;
  const metadata = layerMetadataOf(state);
  const nameOfLayer = (index: number) => layerName(metadata, index);
  const nameOf = (card: CardId) => cardName(card, term, lights.split, nameOfLayer);

  const byLayer = useMemo(
    () => Array.from({ length: bundle.caps.num_layers }, (_, index) => cardsOnLayer(rules, index)),
    [rules, bundle.caps.num_layers],
  );
  const set = byLayer[layer] ?? new Map<CardId, number[]>();

  /** The cards the firmware's compiled lights already show on this layer. */
  const builtIn = useMemo(() => {
    const found = new Map<CardId, Rules>();
    for (const cell of state.reports.lighting.conditionalScenes) {
      const conditions = { ...cell.conditions, layer: cell.conditions.layer ?? { layer, active: true } };
      const rule = { cell: { ...cell, conditions } } as Rules[number];
      const card = matchRule(rule, layer)?.card;
      // A compiled colour with no condition is a colour, not a layer indicator.
      if (card && (cell.conditions.battery || cell.conditions.output_mode || cell.conditions.layer)) found.set(card, [...(found.get(card) ?? []), rule]);
    }
    return found;
  }, [state.reports.lighting.conditionalScenes, layer]);

  const selection = selectedKeys(state.view.selection);
  const chosenKey = selection.length > 0 ? keys.find((key) => key.row === selection.at(-1)!.row && key.col === selection.at(-1)!.col) : undefined;
  const clicked = store.layer === layer ? store.card : null;
  const onKey = chosenKey?.ledId === undefined ? [] : keyCards(rules, layer, chosenKey.ledId).map((each) => each.card);
  /** The card being edited: the one picked for, else the chosen key's, else the one clicked. */
  const active: CardId | null = store.picking && store.picking !== "rule" ? clicked : chosenKey ? (clicked && onKey.includes(clicked) ? clicked : (onKey[0] ?? null)) : clicked;

  const keyOfLed = (led: number) => keys.find((key) => key.ledId === led);
  const placeOf = (led: number) => {
    const key = keyOfLed(led);
    return key ? keyPlaceName(key) : `LED ${led}`;
  };
  const selectKey = (key: KeyView) => dispatch({ type: "select", selection: { type: "key", row: key.row, col: key.col } });

  /** One change: the new table, and the keys that got a light. */
  const apply = async (next: Rules, lit: readonly number[] = []) => {
    if (next === rules) return;
    const result = await io.apply("set_status_lights", { layer, rules: next, leds: lit });
    if (!result.ok && !result.guarded) showToast(`The light was not changed: ${result.message}`, { tone: "danger" });
    return result.ok;
  };

  const say = (card: CardId, leds: readonly number[]) => {
    const gone = replacedBy(rules, layer, leds, card);
    if (gone.length === 0) return;
    const names = [...new Set(gone.map((each) => nameOf(each.card)))].join(", ");
    const places = [...new Set(gone.map((each) => placeOf(each.led)))].join(", ");
    showToast(term("status.replaced", { light: names, key: places }));
  };

  /** Puts a card's light on keys that do not have it. A battery on three to eight keys is a bar. */
  const assign = async (card: CardId, chosen: readonly KeyView[], style?: BarStyle) => {
    const lit = chosen.flatMap((key) => (key.ledId === undefined ? [] : [key.ledId]));
    if (lit.length === 0) return void showToast(term("lights.noLed"));
    const bar = cardKind(card) === "battery" && lit.length >= MIN_BAR_SEGMENTS && lit.length <= MAX_BAR_SEGMENTS;
    const leds = bar ? lights.fillOrder(lit) : lit;
    const next = bar ? withBatteryBar(rules, layer, card, leds, style ?? batteryBarOf(rules, layer, card)?.style ?? "bands") : withCardKeys(rules, layer, card, leds);
    if (!(await apply(next, leds))) return;
    say(card, leds);
    statusStore.set({ reveal: true });
  };

  const stopPicking = () => {
    if (statusStore.get().picking === "keys") lightView.setSelecting(false);
    statusStore.set({ picking: null });
  };

  const pick = (mode: PickMode, card: CardId) => statusStore.set({ picking: mode, card, layer });

  /** Gathers a battery's keys on the board, starting from those it has. */
  const pickKeys = (card: CardId) => {
    const has = (set.get(card) ?? []).flatMap((led) => keyOfLed(led) ?? []);
    dispatch({ type: "select", selection: null });
    if (has.length > 0) dispatch({ type: "selectKeys", keys: has.map(({ row, col }) => ({ row, col })), how: "add" });
    lightView.setSelecting(true);
    pick("keys", card);
  };

  /** Done with the battery's keys: they are its light, in place of where it was. */
  const keysDone = async (card: CardId) => {
    const chosen = ledsOf(keys, selection);
    if (!batteryFits(chosen.length)) return;
    const had = set.get(card) ?? [];
    let put: boolean | undefined;
    const bar = batteryBarOf(rules, layer, card);
    if (chosen.length >= MIN_BAR_SEGMENTS) {
      const leds = lights.fillOrder(chosen);
      put = await apply(withBatteryBar(rules, layer, card, leds, bar?.style ?? "bands"), leds);
      if (put) say(card, leds);
    } else {
      const kept = bar ? withoutCard(rules, layer, card) : withoutCard(rules, layer, card, had.filter((led) => led !== chosen[0]));
      put = await apply(withCardKeys(kept, layer, card, chosen), chosen);
      if (put) say(card, chosen);
    }
    stopPicking();
    const first = keyOfLed(chosen[0]);
    if (first) selectKey(first);
    statusStore.set({ byCard: true, reveal: put === true });
  };

  /** A click on a card. A set card only chooses its key; an empty one goes on
   *  the key you chose, else waits for one. */
  const click = async (card: CardId) => {
    const { picking, card: waiting, byCard } = statusStore.get();
    stopPicking();
    const has = set.get(card);
    if (picking && waiting === card) return void (has && statusStore.set({ reveal: true }));
    const first = has && keyOfLed(has[0]);
    if (has) {
      statusStore.set({ card, layer, byCard: true, reveal: true });
      if (first) selectKey(first);
      return;
    }
    if (chosenKey && !byCard) {
      const chosen = selection.flatMap((place) => keys.find((key) => key.row === place.row && key.col === place.col) ?? []);
      statusStore.set({ card, layer, byCard: true });
      return assign(card, chosen);
    }
    if (cardKind(card) === "battery") return pickKeys(card);
    pick("assign", card);
  };

  return {
    lights,
    layer,
    rules,
    set,
    byLayer,
    builtIn,
    active,
    picking: store.layer === layer ? store.picking : null,
    chosenKey,
    selection,
    nameOf,
    nameOfLayer,
    keyOfLed,
    placeOf,
    selectKey,
    apply,
    assign,
    click,
    pick,
    pickKeys,
    keysDone,
    stopPicking,
  };
}

export type StatusCards = ReturnType<typeof useStatusCards>;
