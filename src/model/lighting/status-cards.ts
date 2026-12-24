// The Status tab's lights as cards: which keys of a layer each has, its states'
// colours, and the rule table after a light is made, recoloured, given another
// key or removed. An edit changes only the rules of that light on that layer,
// keeping their order, timing and conditions; so a light MoErgo's Magic layer
// made stays as it was in everything you did not change. Pure.

import type { LightingEffect, LightingRgb8 } from "../lighting-types";
import { LED_PRESETS } from "./color";
import { buildEffect, effectKind, effectRgb, effectTiming } from "./effect";
import type { Rule, Rules } from "./rules";
import { LAYER_COLOR, statusRules, type StatusLight } from "./status-light";
import { cardKind, cardNumber, keyCards, ownRules, type CardId, type KeyCard } from "./status-match";
import { batteryBarRules, MAX_BAR_SEGMENTS, MIN_BAR_SEGMENTS, type BarStyle } from "./status-presets";

const BLACK: LightingRgb8 = { r: 0, g: 0, b: 0 };
export const isDark = (color: LightingRgb8) => color.r === 0 && color.g === 0 && color.b === 0;

/** The lock a key's binding toggles, tapped or held; null for any other binding. */
export function lockKeyOf(action: unknown): "caps_lock" | "num_lock" | "scroll_lock" | null {
  const hid = action === undefined ? null : /"Hid":"(?:Locking)?(Caps|Num|Scroll)Lock"/.exec(JSON.stringify(action));
  return hid ? (`${hid[1].toLowerCase()}_lock` as "caps_lock" | "num_lock" | "scroll_lock") : null;
}

/** Each card's keys (LEDs) on a layer. */
export function cardsOnLayer(rules: Rules, layer: number): Map<CardId, number[]> {
  const found = new Map<CardId, number[]>();
  const leds = new Set(rules.filter((rule) => rule.cell.conditions.layer?.layer === layer).map((rule) => rule.cell.led_id));
  for (const led of [...leds].sort((a, b) => a - b)) {
    for (const { card } of keyCards(rules, layer, led)) found.set(card, [...(found.get(card) ?? []), led]);
  }
  return found;
}

/** The light a card makes when it is first put on a key. */
export function newLight(card: CardId): StatusLight {
  const kind = cardKind(card);
  if (kind === "caps_lock" || kind === "num_lock" || kind === "scroll_lock") return { kind: "lock", lock: kind, on: LED_PRESETS[0], off: null };
  if (kind === "battery") return { kind: "battery", node: cardNumber(card), level: 40, below: LED_PRESETS[0], above: LED_PRESETS[3] };
  if (kind === "bluetooth") return { kind: "bluetooth", profile: cardNumber(card) };
  if (kind === "layer") return { kind: "layer", shown: cardNumber(card) };
  return { kind: kind as "usb" | "effects" | "policy" | "maintenance" };
}

const cardOn = (rules: Rules, layer: number, led: number, card: CardId): KeyCard | undefined => keyCards(rules, layer, led).find((each) => each.card === card);

/** Every rule of a card's states, over all its keys. */
function cardRules(rules: Rules, layer: number, card: CardId): KeyCard["rules"] {
  return (cardsOnLayer(rules, layer).get(card) ?? []).flatMap((led) => cardOn(rules, layer, led, card)?.rules ?? []);
}

/** The colour of each state the card has, the first key's where keys differ. */
export function slotColors(rules: Rules, layer: number, card: CardId): Map<string, LightingRgb8> {
  const colors = new Map<string, LightingRgb8>();
  for (const { rule, slot } of cardRules(rules, layer, card)) if (!colors.has(slot)) colors.set(slot, effectRgb(rule.cell.effect));
  return colors;
}

/** The state a lit board shows a light in. */
const SHOWN_SLOT = ["on", "above", "high", "active", "unlocked", "AlwaysOn", "lit", "plugged"];

export function shownEffect(found: KeyCard): LightingEffect {
  const shown = SHOWN_SLOT.map((slot) => found.rules.find((each) => each.slot === slot)).find(Boolean) ?? found.rules[0];
  return shown.rule.cell.effect;
}

/** The dots a card shows: its states' colours, dark ones left out, each once. */
export function cardDots(rules: readonly { rule: Rule }[]): LightingRgb8[] {
  const seen = new Map<string, LightingRgb8>();
  for (const { rule } of rules) {
    const color = effectRgb(rule.cell.effect);
    if (!isDark(color)) seen.set(`${color.r},${color.g},${color.b}`, color);
  }
  return [...seen.values()];
}

/** A state's effect as a new light has it. */
export function defaultEffect(layer: number, card: CardId, slot: string, bar?: BarStyle): LightingEffect {
  if (bar) {
    const sample = batteryBarRules({ layer, node: cardNumber(card), leds: [0, 1, 2], style: bar });
    const match = keyCards(sample, layer, 0)[0].rules.find((each) => each.slot === slot);
    if (match) return match.rule.cell.effect;
  }
  const own = keyCards(statusRules(layer, 0, newLight(card)), layer, 0)[0]?.rules.find((each) => each.slot === slot);
  return own?.rule.cell.effect ?? { Solid: { color: cardKind(card) === "layer" ? LAYER_COLOR : BLACK } };
}

const recolored = (effect: LightingEffect, color: LightingRgb8) => buildEffect(effectKind(effect), color, effectTiming(effect));
const withEffect = (rule: Rule, effect: LightingEffect): Rule => ({ ...rule, cell: { ...rule.cell, effect } });

/** The table with these states of a card given `color` (null: dark), or their
 *  default again. A lock without a rule for a state gets one. */
export function withSlotColor(rules: Rules, layer: number, card: CardId, slots: readonly string[], color: LightingRgb8 | null | "default", bar?: BarStyle): Rules {
  const leds = cardsOnLayer(rules, layer).get(card) ?? [];
  const next = new Map<Rule, Rule>();
  const added: Rule[] = [];
  for (const led of leds) {
    const found = cardOn(rules, layer, led, card)!;
    for (const slot of slots) {
      const matching = found.rules.filter((each) => each.slot === slot);
      for (const { rule } of matching) {
        next.set(rule, withEffect(rule, color === "default" ? defaultEffect(layer, card, slot, bar) : recolored(rule.cell.effect, color ?? BLACK)));
      }
      if (matching.length === 0 && (slot === "on" || slot === "off")) {
        const made = keyCards(statusRules(layer, led, newLight(card)), layer, led)[0].rules.find((each) => each.slot === slot)!.rule;
        added.push(color === "default" ? made : withEffect(made, recolored(made.cell.effect, color ?? BLACK)));
      }
    }
  }
  return next.size === 0 && added.length === 0 ? rules : [...rules.map((rule) => next.get(rule) ?? rule), ...added];
}

/** The level a battery level light changes colour at. */
export function batteryLevel(rules: Rules, layer: number, card: CardId): number {
  const all = cardRules(rules, layer, card);
  const above = all.find((each) => each.slot === "above")?.rule.cell.conditions.battery?.min_level;
  const below = all.find((each) => each.slot === "below")?.rule.cell.conditions.battery?.max_level;
  return above ?? (below === undefined ? 40 : below + 1);
}

export function withBatteryLevel(rules: Rules, layer: number, card: CardId, level: number): Rules {
  const own = new Map(cardRules(rules, layer, card).map((each) => [each.rule, each.slot]));
  return rules.map((rule) => {
    const slot = own.get(rule);
    const battery = rule.cell.conditions.battery;
    if (!slot || !battery) return rule;
    const bounds = slot === "above" ? { min_level: level } : { max_level: level - 1 };
    return { ...rule, cell: { ...rule.cell, conditions: { ...rule.cell.conditions, battery: { ...battery, ...bounds } } } };
  });
}

/** The table without these keys' lights (all of them, whatever they are). */
function cleared(rules: Rules, layer: number, leds: readonly number[]): Rules {
  const own = new Set(leds.flatMap((led) => [...ownRules(rules, layer, led)]));
  return own.size === 0 ? rules : rules.filter((rule) => !own.has(rule));
}

/** The cards that giving these keys `card` takes a light away from, per key. */
export function replacedBy(rules: Rules, layer: number, leds: readonly number[], card: CardId): Array<{ led: number; card: CardId }> {
  return leds.flatMap((led) => keyCards(rules, layer, led).filter((each) => each.card !== card).map((each) => ({ led, card: each.card })));
}

/** The table with `card` on these keys too: a copy of how its first key has it,
 *  else a new one. What the keys showed before goes. A key that has it keeps it. */
export function withCardKeys(rules: Rules, layer: number, card: CardId, leds: readonly number[]): Rules {
  const has = cardsOnLayer(rules, layer).get(card) ?? [];
  const added = leds.filter((led) => !has.includes(led));
  if (added.length === 0) return rules;
  const source = has.length > 0 ? cardOn(rules, layer, has[0], card)!.rules : null;
  const made = added.flatMap((led) =>
    source ? source.map(({ rule }) => ({ ...rule, cell: { ...rule.cell, led_id: led } })) : statusRules(layer, led, newLight(card)),
  );
  return [...cleared(rules, layer, added), ...made];
}

/** The table without this card on these keys; without keys given, on none. */
export function withoutCard(rules: Rules, layer: number, card: CardId, leds?: readonly number[]): Rules {
  const from = leds ?? cardsOnLayer(rules, layer).get(card) ?? [];
  const own = new Set(from.flatMap((led) => (cardOn(rules, layer, led, card)?.rules ?? []).map((each) => each.rule)));
  return rules.filter((rule) => !own.has(rule));
}

export interface BatteryBar {
  /** Empty to full. */
  leds: number[];
  style: BarStyle;
}

/** The battery bar a half has on a layer: three to eight keys that each light
 *  while it charges and from their own level up. Null when the half's lights
 *  there are level lights, or there are none. */
export function batteryBarOf(rules: Rules, layer: number, card: CardId): BatteryBar | null {
  const leds = cardsOnLayer(rules, layer).get(card) ?? [];
  if (leds.length < MIN_BAR_SEGMENTS || leds.length > MAX_BAR_SEGMENTS) return null;
  const keys = leds.map((led) => ({ led, own: cardOn(rules, layer, led, card)!.rules }));
  if (!keys.every(({ own }) => own.some((each) => each.slot === "charging"))) return null;
  const startsAt = (own: KeyCard["rules"]) =>
    Math.min(...own.filter((each) => each.slot !== "charging").map((each) => each.rule.cell.conditions.battery!.min_level ?? 0), 101);
  const stock = keys.some(({ own }) => own.some((each) => [19, 39].includes(each.rule.cell.conditions.battery!.max_level ?? -1)));
  return { leds: keys.sort((a, b) => startsAt(a.own) - startsAt(b.own)).map(({ led }) => led), style: stock ? "stock" : "bands" };
}

/** The half's battery light made a bar over `leds` (empty to full), in place of
 *  what it had and what those keys showed; the colours it had are kept. */
export function withBatteryBar(rules: Rules, layer: number, card: CardId, leds: readonly number[], style: BarStyle): Rules {
  const had = batteryBarOf(rules, layer, card) ? slotColors(rules, layer, card) : new Map<string, LightingRgb8>();
  const without = cleared(withoutCard(rules, layer, card), layer, leds);
  const made = [...without, ...batteryBarRules({ layer, node: cardNumber(card), leds: [...leds], style })];
  return [...had].reduce((table, [slot, color]) => withSlotColor(table, layer, card, [slot], color, style), made);
}
