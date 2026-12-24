// Which status light a condition rule belongs to, told by its conditions and
// never by its colour (ADR 0121): a changed colour stays with its light. A
// key's rules of one light count only when they are enough of it (a Bluetooth
// profile needs its free and paired rules, and so on); anything else is a rule
// of its own, edited under Status light rules. Pure.

import type { Rule, Rules } from "./rules";

/** A light's identity on a layer: "caps_lock", "num_lock", "scroll_lock",
 *  "battery:0" (a half), "bluetooth:1" (a profile, from 0), "usb", "effects",
 *  "policy", "maintenance" or "layer:2" (on while that layer is). */
export type CardId = string;

export const cardKind = (card: CardId): string => card.split(":")[0];
export const cardNumber = (card: CardId): number => Number(card.split(":")[1] ?? 0);

/** One state of a light, such as a lock's "on" or a profile's "paired". */
export interface Match {
  card: CardId;
  slot: string;
}

export interface KeyCard {
  card: CardId;
  rules: Array<{ rule: Rule; slot: string }>;
}

const ORDER = ["caps_lock", "num_lock", "scroll_lock", "battery", "bluetooth", "usb", "effects", "policy", "maintenance", "layer"];

/** The states a key's rules must hold to be that light; none named: any one will do. */
const NEEDED: Record<string, string[]> = {
  bluetooth: ["free", "paired"],
  usb: ["unplugged", "plugged"],
  effects: ["on", "off"],
  policy: ["AlwaysOn", "AlwaysOff", "PoweredOnly"],
  maintenance: ["unlocked", "locked"],
};

function connectionMatch(rule: Rule): Match | null {
  const { transport, profile, ble_state, bonded, usb_connected } = rule.connection!;
  const none = (...fields: unknown[]) => fields.every((field) => field === undefined);
  if (bonded) return none(transport, profile, ble_state, usb_connected) ? { card: `bluetooth:${bonded.slot}`, slot: bonded.bonded ? "paired" : "free" } : null;
  if (usb_connected !== undefined) return none(transport, profile, ble_state) ? { card: "usb", slot: usb_connected ? "plugged" : "unplugged" } : null;
  if (transport === "Usb") return none(profile, ble_state) ? { card: "usb", slot: "active" } : null;
  if (profile === undefined || ble_state === undefined) return null;
  const card = `bluetooth:${profile}`;
  if (transport === "Ble") return ble_state === "Connected" ? { card, slot: "active" } : null;
  return transport === undefined ? { card, slot: ble_state.toLowerCase() } : null;
}

/** The light and state one rule is, while `layer` is on; null for any other rule. */
export function matchRule(rule: Rule, layer: number): Match | null {
  const { conditions } = rule.cell;
  if (conditions.layer?.layer !== layer || conditions.layer.active !== true) return null;
  if (rule.split_transport || rule.unknown_predicates?.length) return null;
  const { battery, output_mode } = conditions;
  const { indicators, connection, effects, maintenance, layers } = rule;
  const families = [battery, output_mode, indicators, connection, effects, maintenance, layers].filter((each) => each !== undefined).length;
  if (families > 1) return null;
  if (indicators) {
    const set = Object.entries(indicators).filter(([, value]) => value !== undefined);
    return set.length === 1 ? { card: set[0][0], slot: set[0][1] ? "on" : "off" } : null;
  }
  if (battery) {
    const card = `battery:${battery.node}`;
    if (battery.charge === "Charging") return { card, slot: "charging" };
    return battery.charge === "Any" ? { card, slot: "level" } : null;
  }
  if (connection) return connectionMatch(rule);
  if (effects) return { card: "effects", slot: effects.enabled ? "on" : "off" };
  if (output_mode) return { card: "policy", slot: output_mode };
  if (maintenance) return { card: "maintenance", slot: maintenance.unlocked ? "unlocked" : "locked" };
  if (!layers) return { card: `layer:${layer}`, slot: "lit" };
  const shown = Math.log2(layers.active);
  return layers.inactive === 0 && Number.isInteger(shown) ? { card: `layer:${shown}`, slot: "lit" } : null;
}

/** A battery's rules of one key: a bar's segment has a charging rule, a level
 *  light has one colour below its level and one above. */
function batterySlots(rules: KeyCard["rules"]): KeyCard["rules"] | null {
  const bar = rules.some(({ slot }) => slot === "charging");
  const named = rules.map(({ rule, slot }) => {
    if (slot !== "level") return { rule, slot };
    const { min_level, max_level } = rule.cell.conditions.battery!;
    if (bar) return { rule, slot: max_level === undefined ? "high" : max_level <= 20 ? "low" : "mid" };
    if (min_level !== undefined && max_level === undefined) return { rule, slot: "above" };
    return { rule, slot: min_level === undefined && max_level !== undefined ? "below" : "" };
  });
  return named.every(({ slot }) => slot !== "") ? named : null;
}

/** The lights a key has while `layer` is on, the first one the key is named for first. */
export function keyCards(rules: Rules, layer: number, led: number): KeyCard[] {
  const found = new Map<CardId, KeyCard["rules"]>();
  for (const rule of rules) {
    if (rule.cell.led_id !== led) continue;
    const match = matchRule(rule, layer);
    if (match) found.set(match.card, [...(found.get(match.card) ?? []), { rule, slot: match.slot }]);
  }
  return [...found]
    .flatMap(([card, own]): KeyCard[] => {
      const kind = cardKind(card);
      if (kind === "battery") {
        const named = batterySlots(own);
        return named ? [{ card, rules: named }] : [];
      }
      const has = new Set(own.map(({ slot }) => slot));
      return (NEEDED[kind] ?? []).every((slot) => has.has(slot)) ? [{ card, rules: own }] : [];
    })
    .sort((a, b) => ORDER.indexOf(cardKind(a.card)) - ORDER.indexOf(cardKind(b.card)) || cardNumber(a.card) - cardNumber(b.card));
}

/** The rules of `rules` that are the key's own lights on this layer. */
export const ownRules = (rules: Rules, layer: number, led: number): Set<Rule> =>
  new Set(keyCards(rules, layer, led).flatMap((each) => each.rules.map(({ rule }) => rule)));
