// The light being edited, in the panel's left column (below the cards where
// the panel is stacked): whose colours it holds, its keys, its colours and the other things
// it has to say. It acts on the layer shown only.

import {
  batteryBarOf,
  batteryLevel,
  defaultEffect,
  slotColors,
  withBatteryBar,
  withBatteryLevel,
  withoutCard,
  withSlotColor,
} from "../../../model/lighting/status-cards";
import { effectRgb } from "../../../model/lighting/effect";
import { BATTERY_LEVELS } from "../../../model/lighting/status-light";
import { cardKind } from "../../../model/lighting/status-match";
import { BAR_STYLES } from "../../../model/lighting/status-presets";
import { TrashIcon } from "../../shared/icons";
import { Button, Segmented } from "../../shared/kit";
import { useTerms, type TermId } from "../../shared/terms";
import { ColorRow } from "./ColorRow";
import { batteryFits, useStatusCards } from "./useStatusCards";

/** A light's states in the order shown, each with the rule states it stands for. */
const STATES: Record<string, Array<{ label: string | { term: TermId }; slots: string[] }>> = {
  lock: [{ label: "When on", slots: ["on"] }, { label: "When off", slots: ["off"] }],
  battery: [{ label: "Below", slots: ["below"] }, { label: "Above", slots: ["above"] }],
  bar: [
    { label: "Full", slots: ["high"] },
    { label: "Medium", slots: ["mid"] },
    { label: "Low", slots: ["low"] },
    { label: "Charging", slots: ["charging"] },
  ],
  bluetooth: [
    { label: "Free", slots: ["free"] },
    { label: "Paired", slots: ["paired"] },
    { label: "Pairing", slots: ["advertising"] },
    { label: { term: "status.chosen" }, slots: ["inactive", "connected"] },
    { label: "In use", slots: ["active"] },
  ],
  usb: [{ label: "Unplugged", slots: ["unplugged"] }, { label: "Plugged in", slots: ["plugged"] }, { label: "In use", slots: ["active"] }],
  effects: [{ label: "Effects on", slots: ["on"] }, { label: "Effects off", slots: ["off"] }],
  policy: [{ label: "Always on", slots: ["AlwaysOn"] }, { label: "Always off", slots: ["AlwaysOff"] }, { label: { term: "status.poweredOnly" }, slots: ["PoweredOnly"] }],
  maintenance: [{ label: "Unlocked", slots: ["unlocked"] }, { label: "Locked", slots: ["locked"] }],
  layer: [{ label: { term: "keyLight.color" }, slots: ["lit"] }],
};

export function StatusLightPanel() {
  const term = useTerms();
  const cards = useStatusCards();
  const { active: card, rules, layer, set, lights, picking, chosenKey, selection } = cards;
  const noLed = chosenKey && chosenKey.ledId === undefined && <p className="text-small text-warn">{term("lights.noLed")}</p>;
  if (!card) return noLed || null;

  const leds = set.get(card) ?? [];
  const kind = cardKind(card);
  const lock = card.endsWith("_lock");
  const bar = kind === "battery" ? batteryBarOf(rules, layer, card) : null;
  const colors = slotColors(rules, layer, card);
  const name = cards.nameOf(card);
  const several = leds.length > 1 && !bar;
  const states = STATES[lock ? "lock" : bar ? "bar" : kind].filter((state) => lock || state.slots.some((slot) => colors.has(slot)));
  const remove = (from?: number[]) => void cards.apply(withoutCard(rules, layer, card, from));
  const trash = (label: string, onClick: () => void) => (
    <Button variant="ghost" className="px-2 py-1" title={label} aria-label={label} onClick={onClick}>
      <TrashIcon size={14} />
    </Button>
  );

  return (
    <div className="flex flex-col gap-3 border-t border-line-soft pt-3" data-status-panel={card}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-ui font-semibold text-ink">{term("status.colorsOf", { light: name })}</span>
        {lights.writable && leds.length > 0 && !several && trash(term("status.delete", { light: name }), () => remove())}
      </div>
      {noLed}
      {picking === "keys" ? (
        <div className="flex flex-col gap-2">
          <p className="text-small text-accent">{term("status.pickKeys")}</p>
          <div className="flex gap-2">
            <Button variant="primary" disabled={!batteryFits(selection.length)} onClick={() => void cards.keysDone(card)}>
              {term("status.done", { count: selection.length })}
            </Button>
            <Button onClick={cards.stopPicking}>Cancel</Button>
          </div>
        </div>
      ) : (
        picking && <p className="text-small text-accent">{term("lights.pickKey")}</p>
      )}
      {several && (
        <ul className="flex flex-col gap-1" data-status-keys>
          {leds.map((led) => (
            <li key={led} className="flex items-center gap-1">
              <button
                type="button"
                className="min-w-0 flex-1 cursor-pointer truncate rounded-lg border border-line-soft px-2.5 py-1 text-left text-small text-ink hover:border-line-strong"
                onClick={() => {
                  const key = cards.keyOfLed(led);
                  if (key) cards.selectKey(key);
                }}
              >
                {cards.placeOf(led)}
              </button>
              {lights.writable && trash(term("status.delete", { light: `${name}, ${cards.placeOf(led)}` }), () => remove([led]))}
            </li>
          ))}
        </ul>
      )}
      {leds.length > 0 && (
        <fieldset disabled={!lights.writable} className="flex min-w-0 flex-col gap-2">
          {kind === "battery" && !bar && (
            <Segmented
              items={BATTERY_LEVELS.map((level) => ({ value: String(level), label: `${level}%` }))}
              value={String(batteryLevel(rules, layer, card))}
              onChange={(level) => void cards.apply(withBatteryLevel(rules, layer, card, Number(level)))}
            />
          )}
          {bar && (
            <Segmented
              items={BAR_STYLES.map((style) => ({ value: style.id, label: term(`status.style.${style.id}`), title: style.label }))}
              value={bar.style}
              onChange={(style) => void cards.apply(withBatteryBar(rules, layer, card, bar.leds, style), bar.leds)}
            />
          )}
          {states.map((state) => {
            const slot = state.slots.find((each) => colors.has(each)) ?? state.slots[0];
            const initial = effectRgb(defaultEffect(layer, card, slot, bar?.style));
            return (
              <ColorRow
                key={`${card}:${slot}`}
                label={typeof state.label === "string" ? state.label : term(state.label.term)}
                color={colors.get(slot) ?? { r: 0, g: 0, b: 0 }}
                initial={initial}
                lights={lights}
                open={lock}
                onPick={(color) => void cards.apply(withSlotColor(rules, layer, card, state.slots, color, bar?.style))}
                onReset={() => void cards.apply(withSlotColor(rules, layer, card, state.slots, "default", bar?.style))}
              />
            );
          })}
        </fieldset>
      )}
      {lights.writable && leds.length > 0 && picking !== "keys" && (
        <div className="flex flex-wrap gap-2">
          {kind === "battery" ? (
            <Button onClick={() => cards.pickKeys(card)}>Choose keys</Button>
          ) : (
            <Button aria-pressed={picking === "add"} onClick={() => (picking === "add" ? cards.stopPicking() : cards.pick("add", card))}>
              + Add key
            </Button>
          )}
          {several && <Button variant="danger" onClick={() => remove()}>Delete all</Button>}
        </div>
      )}
    </div>
  );
}
