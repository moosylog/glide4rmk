// A key's status light: what its LED shows about the keyboard rather than one
// colour. Each lives in the firmware's rule table, as rules on the key's LED
// while its layer is on:
// - Lock light: one colour while Caps, Num or Scroll Lock is on, another (or
//   dark) while it is off;
// - Battery level: one colour below a level, another above, for either half;
// - Bluetooth profile and USB: their states, in the colours of the Glove80
//   status preset;
// - RGB effects: green while the effects are on, dim red while off;
// - Lighting policy: green always on, red always off, blue only on USB power;
// - Maintenance lock: green unlocked, red locked;
// - Layer indicator: one colour while another layer (or this one) is on.
// A battery bar is several keys' battery lights at once (key-light.ts). Which
// rules are a light is told by their conditions (status-match.ts), so a light
// keeps being itself after its colours are changed. Pure.

import type { LightingEffect, LightingRgb8 } from "../lighting-types";
import { effectRgb } from "./effect";
import type { Rule, Rules } from "./rules";
import { cardKind, cardNumber, keyCards, ownRules } from "./status-match";
import { bleStatusRules, effectsStatusRules, policyStatusRules, STATUS_COLORS, usbStatusRules } from "./status-presets";

export type Lock = "caps_lock" | "num_lock" | "scroll_lock";
export const BATTERY_LEVELS = [20, 40, 60, 80] as const;

export type StatusLight =
  /** `off` null: dark while the lock is off. */
  | { kind: "lock"; lock: Lock; on: LightingRgb8; off: LightingRgb8 | null }
  /** `node`: whose battery, on a split board 0 the left half and 1 the right;
   *  unset, the half the key is on. */
  | { kind: "battery"; level: number; below: LightingRgb8; above: LightingRgb8; node?: number }
  /** `profile`: the firmware's slot, from 0. */
  | { kind: "bluetooth"; profile: number }
  | { kind: "usb" }
  | { kind: "effects" }
  | { kind: "policy" }
  | { kind: "maintenance" }
  /** `shown`: the layer whose being on lights it. */
  | { kind: "layer"; shown: number };

const BLACK: LightingRgb8 = { r: 0, g: 0, b: 0 };
const isBlack = (c: LightingRgb8) => c.r === 0 && c.g === 0 && c.b === 0;
const GREEN: LightingRgb8 = { r: 0, g: 128, b: 0 };
const DIM_RED: LightingRgb8 = { r: 128, g: 0, b: 0 };
/** A layer indicator's colour until another is picked: MoErgo's. */
export const LAYER_COLOR: LightingRgb8 = { r: 255, g: 0, b: 255 };
const solid = (color: LightingRgb8): LightingEffect => ({ Solid: { color } });

/** The colour a lit board shows for a status light: a lock lit, a battery above
 *  its level, a profile or USB in use. */
export function statusShownColor(light: StatusLight): LightingRgb8 {
  if (light.kind === "lock") return light.on;
  if (light.kind === "battery") return light.above;
  if (light.kind === "layer") return LAYER_COLOR;
  if (light.kind === "effects" || light.kind === "policy" || light.kind === "maintenance") return GREEN;
  return effectRgb(STATUS_COLORS.active);
}

/* ---- reading and writing ---------------------------------------------- */

function newRule(layer: number, led: number, color: LightingRgb8): Rule {
  return {
    cell: {
      conditions: { layer: { layer, active: true }, battery: undefined, output_mode: undefined },
      led_id: led,
      effect: solid(color),
    },
    connection: undefined,
    effects: undefined,
    layers: undefined,
    indicators: undefined,
    maintenance: undefined,
    split_transport: undefined,
  };
}

/** The status light a key has on a layer, read from its rules. */
export function statusLightOf(rules: Rules, layer: number, led: number): StatusLight | null {
  const [first] = keyCards(rules, layer, led);
  if (!first) return null;
  const kind = cardKind(first.card);
  const of = (slot: string) => first.rules.find((each) => each.slot === slot)?.rule;
  const colorOf = (rule: Rule | undefined) => (rule ? effectRgb(rule.cell.effect) : null);
  if (kind === "caps_lock" || kind === "num_lock" || kind === "scroll_lock") {
    const off = colorOf(of("off"));
    return { kind: "lock", lock: kind, on: colorOf(of("on")) ?? BLACK, off: off && !isBlack(off) ? off : null };
  }
  if (kind === "battery") {
    const above = of("above") ?? of("high");
    const below = of("below") ?? of("low");
    const level = above?.cell.conditions.battery?.min_level ?? (below?.cell.conditions.battery?.max_level ?? 39) + 1;
    return { kind: "battery", node: cardNumber(first.card), level, below: colorOf(below) ?? BLACK, above: colorOf(above) ?? BLACK };
  }
  if (kind === "bluetooth") return { kind: "bluetooth", profile: cardNumber(first.card) };
  if (kind === "layer") return { kind: "layer", shown: cardNumber(first.card) };
  return { kind: kind as "usb" | "effects" | "policy" | "maintenance" };
}

/** A new light's rules on a key. */
export function statusRules(layer: number, led: number, light: StatusLight, keyNode = 0): Rules {
  if (light.kind === "bluetooth") return bleStatusRules(layer, led, light.profile);
  if (light.kind === "usb") return usbStatusRules(layer, led);
  if (light.kind === "effects") return effectsStatusRules(layer, led);
  if (light.kind === "policy") return policyStatusRules(layer, led);
  if (light.kind === "maintenance") {
    return [true, false].map((unlocked) => ({ ...newRule(layer, led, unlocked ? GREEN : DIM_RED), maintenance: { unlocked } }));
  }
  if (light.kind === "layer") {
    const rule = newRule(layer, led, LAYER_COLOR);
    if (light.shown !== layer) rule.layers = { active: 2 ** light.shown, inactive: 0 };
    return [rule];
  }
  if (light.kind === "lock") {
    const state = (value: boolean, color: LightingRgb8) => {
      const rule = newRule(layer, led, color);
      rule.indicators = { num_lock: undefined, caps_lock: undefined, scroll_lock: undefined, [light.lock]: value };
      return rule;
    };
    return [state(false, light.off ?? BLACK), state(true, light.on)];
  }
  const node = light.node ?? keyNode;
  const level = (color: LightingRgb8, min: number | undefined, max: number | undefined) => {
    const rule = newRule(layer, led, color);
    rule.cell.conditions.battery = { node, min_level: min, max_level: max, charge: "Any" };
    return rule;
  };
  return [level(light.below, undefined, light.level - 1), level(light.above, light.level, undefined)];
}

/** The rules with this key's status light replaced by `light` (none: removed). */
export function withStatusLight(rules: Rules, layer: number, led: number, light: StatusLight | null, keyNode = 0): Rules {
  const own = ownRules(rules, layer, led);
  const kept = rules.filter((rule) => !own.has(rule));
  return light ? [...kept, ...statusRules(layer, led, light, keyNode)] : kept;
}

/** The LEDs with a status light of their own on this layer. */
export function statusLightLeds(rules: Rules, layer: number): number[] {
  const leds = new Set(rules.filter((rule) => rule.cell.conditions.layer?.layer === layer).map((rule) => rule.cell.led_id));
  return [...leds].filter((led) => ownRules(rules, layer, led).size > 0);
}

/** The rules without any key's own status light on this layer; the same rules when it has none. */
export function withoutStatusLights(rules: Rules, layer: number): Rules {
  return statusLightLeds(rules, layer).reduce((next, led) => withStatusLight(next, layer, led, null), rules);
}
