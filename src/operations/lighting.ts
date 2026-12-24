// Lighting: a key's light on a layer (its scene cell or its status rules, a
// battery bar over several keys), keys each given their own effect, a layer's
// lights replaced, copied to another or cleared, the rule table replaced, a connection key and a battery bar for Flows to place, and
// the capacity checks every lighting operation shares (MoErgo's Magic layer:
// magic-layer.ts). Pure.

import type { LightingEffect, LightingSceneCell } from "../model/wire";
import type { KeyboardImage } from "../sync/image";
import { planLight, type KeyLight } from "../model/lighting/key-light";
import type { Rules } from "../model/lighting/rules";
import { withoutStatusLights, withStatusLight } from "../model/lighting/status-light";
import { connectionKeyAction, MAX_BAR_SEGMENTS, MIN_BAR_SEGMENTS, replaceBatteryBar, type BatteryBarPreset, type ConnectionKeyPreset } from "../model/lighting/status-presets";
import { needsRoom, oneCellPerKey, overBudgetMessage, sceneBudget } from "../model/lighting/scene-budget";
import { LIGHTING_EFFECT, RGB, RULE } from "../model/item-schemas";
import { about, anyOf, choice, exactly, integer, list, literal, nullable, object, optional, type Schema } from "../model/schema";
import { withKeys } from "./keys";
import { failed, reason, type Operation, type OperationFacts, type OperationResult } from "./types";

/** Why a light or a key for this Bluetooth profile (from 0) cannot be: the keyboard has fewer. */
const noProfile = (profile: number, facts: OperationFacts) =>
  facts.bleProfiles === 0
    ? "This keyboard has no Bluetooth."
    : `This keyboard has ${facts.bleProfiles} Bluetooth profile${facts.bleProfiles === 1 ? "" : "s"}: there is no profile ${profile + 1}.`;

/** The image with these scenes and rules, if the keyboard has room for them. */
export function withLighting(
  image: KeyboardImage,
  facts: OperationFacts,
  parts: { scenes?: LightingSceneCell[]; rules?: Rules },
): OperationResult {
  const { scenes, rules } = parts;
  if (scenes && scenes !== image.scenes) {
    if (facts.sceneCapacity === null) return failed("This keyboard cannot store lighting scenes.");
    const budget = sceneBudget(scenes, facts.sceneCapacity, facts.sceneStyleCapacity);
    if (needsRoom(sceneBudget(image.scenes, facts.sceneCapacity, facts.sceneStyleCapacity), budget)) {
      return failed(overBudgetMessage(budget, image.metadata));
    }
  }
  if (rules && rules !== image.runtimeConditionalScenes) {
    if (facts.ruleCapacity === null) return failed("This keyboard has no rule table.");
    if (rules.length > facts.ruleCapacity) {
      return failed(`This layout needs ${rules.length} rules; the keyboard holds ${facts.ruleCapacity}.`);
    }
  }
  return {
    ok: true,
    image: { ...image, scenes: scenes ?? image.scenes, runtimeConditionalScenes: rules ?? image.runtimeConditionalScenes },
  };
}

const LAYER = about(integer(0), "The layer the keys light on.");
const LED = about(integer(0), "A key's LED.");
const LEDS = about(list(LED), "The keys, by their LEDs.");

const KEY_LIGHT: Schema<KeyLight> = about(
  exactly<KeyLight>()(
    anyOf(
      object({ kind: literal("off") }),
      object({ kind: literal("below") }),
      object({
        kind: literal("color"),
        color: RGB,
        effect: choice(["Solid", "Blink", "Breathe"]),
        timing: object({ periodMs: integer(0), phaseMs: integer(0), duty: about(integer(0, 100), "Blink: percent of the period it is lit."), stepMs: integer(0) }),
      }),
      object({ kind: literal("lock"), lock: choice(["caps_lock", "num_lock", "scroll_lock"]), on: RGB, off: about(nullable(RGB), "null: dark while the lock is off.") }),
      object({
        kind: literal("battery"),
        level: about(integer(0, 100), "The level in percent it changes color at."),
        below: RGB,
        above: RGB,
        node: optional(about(integer(0), "Whose battery: 0 the keyboard or its left half, 1 the right; left out, the key's half.")),
      }),
      object({ kind: literal("bluetooth"), profile: about(integer(0), "The Bluetooth profile, from 0.") }),
      object({ kind: literal("usb") }),
      object({ kind: literal("effects") }),
      object({ kind: literal("policy") }),
      object({ kind: literal("maintenance") }),
      object({ kind: literal("layer"), shown: about(integer(0), "The layer whose being on lights it.") }),
      object({
        kind: literal("bar"),
        style: choice(["bands", "stock"]),
        node: optional(about(integer(0), "Whose battery; left out, the first key's half.")),
      }),
    ),
  ),
  "off; below (the layer below shows); color, with an effect and its timing; a status light (lock, battery, bluetooth, usb, effects, policy, maintenance, layer); or bar, several keys as a battery bar.",
);

const KEY_EFFECTS = about(list(object({ led: LED, effect: LIGHTING_EFFECT })), "Each key's LED and its light.");

export const setKeyLight: Operation<{ layer: number; leds: readonly number[]; light: KeyLight }> = {
  name: "set_key_light",
  description: "Gives keys a light on a layer: off, a color with an effect, the layer below, a status light, or together a battery bar (the keys empty to full).",
  input: object({ layer: LAYER, leds: LEDS, light: KEY_LIGHT }),
  run(image, { layer, leds, light }, facts) {
    if (!image.layers[layer]) return failed(`Layer ${layer} does not exist`);
    if (light.kind === "bluetooth" && light.profile >= facts.bleProfiles) return failed(noProfile(light.profile, facts));
    let plan;
    try {
      plan = planLight(light, leds, layer, image.runtimeConditionalScenes, (led) => facts.ledNodes[led] ?? 0);
    } catch (error) {
      return failed(reason(error));
    }
    const touched = new Set([...plan.erase, ...plan.paint.map((cell) => cell.led_id)]);
    const kept = image.scenes.filter((cell) => cell.layer !== layer || !touched.has(cell.led_id));
    const painted = oneCellPerKey(plan.paint.map((cell): LightingSceneCell => ({ layer, led_id: cell.led_id, effect: cell.effect })));
    const scenes = kept.length === image.scenes.length && painted.length === 0 ? image.scenes : [...kept, ...painted];
    return withLighting(image, facts, { scenes, rules: plan.rules ?? undefined });
  },
};

export const setStatusLights: Operation<{ layer: number; rules: Rules; leds: readonly number[] }> = {
  name: "set_status_lights",
  description: "Changes status lights on a layer: the condition rule table as it is after the change, and the keys that got a light, whose colors set per key on that layer go. One change.",
  input: object({ layer: LAYER, rules: about(list(RULE), "Every rule, top to bottom."), leds: about(list(LED), "The keys that got a status light.") }),
  run(image, { layer, rules, leds }, facts) {
    if (!image.layers[layer]) return failed(`Layer ${layer} does not exist`);
    const lit = new Set(leds);
    const scenes = image.scenes.filter((cell) => cell.layer !== layer || !lit.has(cell.led_id));
    return withLighting(image, facts, { scenes: scenes.length === image.scenes.length ? image.scenes : scenes, rules: [...rules] });
  },
};

export const setKeyEffects: Operation<{ layer: number; cells: ReadonlyArray<{ led: number; effect: LightingEffect }> }> = {
  name: "set_key_effects",
  description: "Gives keys on a layer each its own color and effect, in place of the light each had there, status lights included.",
  input: object({ layer: LAYER, cells: KEY_EFFECTS }),
  run(image, { layer, cells }, facts) {
    if (!image.layers[layer]) return failed(`Layer ${layer} does not exist`);
    const leds = new Set(cells.map((cell) => cell.led));
    const kept = image.scenes.filter((cell) => cell.layer !== layer || !leds.has(cell.led_id));
    const painted = oneCellPerKey(cells.map((cell): LightingSceneCell => ({ layer, led_id: cell.led, effect: cell.effect })));
    const rules = [...leds].reduce((table, led) => withStatusLight(table, layer, led, null), image.runtimeConditionalScenes);
    const rulesChanged = rules.length !== image.runtimeConditionalScenes.length;
    return withLighting(image, facts, { scenes: [...kept, ...painted], rules: rulesChanged ? rules : undefined });
  },
};

export const clearLayerLights: Operation<{ layer: number }> = {
  name: "clear_layer_lights",
  description: "Removes every light set per key on a layer, its colors and its status lights: the firmware's own lights and the layers below show again.",
  input: object({ layer: about(integer(0), "The layer to clear.") }),
  run(image, { layer }, facts) {
    if (!image.layers[layer]) return failed(`Layer ${layer} does not exist`);
    const scenes = image.scenes.filter((cell) => cell.layer !== layer);
    return withLighting(image, facts, {
      scenes: scenes.length === image.scenes.length ? image.scenes : scenes,
      rules: withoutStatusLights(image.runtimeConditionalScenes, layer),
    });
  },
};

export const clearSceneCells: Operation<{ layers?: readonly number[]; leds?: readonly number[] }> = {
  name: "clear_scene_cells",
  description: "Removes the colors set per key on these layers, every layer when none are given, and only on these keys when some are; status lights stay. The firmware's own lights and the effects show again.",
  input: object({
    layers: optional(about(list(integer(0)), "Only these layers; every layer when left out.")),
    leds: optional(about(list(LED), "Only these keys' LEDs; every key when left out.")),
  }),
  run(image, { layers, leds }, facts) {
    const missing = layers?.find((layer) => !image.layers[layer]);
    if (missing !== undefined) return failed(`Layer ${missing} does not exist`);
    const onLayer = layers === undefined ? () => true : (layer: number) => layers.includes(layer);
    const onKey = leds === undefined ? () => true : (led: number) => leds.includes(led);
    const scenes = image.scenes.filter((cell) => !(onLayer(cell.layer) && onKey(cell.led_id)));
    if (scenes.length === image.scenes.length) return { ok: true, image };
    return withLighting(image, facts, { scenes });
  },
};

export const copyLayerLights: Operation<{ from: number; to: number }> = {
  name: "copy_layer_lights",
  description: "Gives a layer the colors set per key on another, in place of its own; its status lights stay, over them.",
  input: object({ from: about(integer(0), "The layer whose colors are copied."), to: about(integer(0), "The layer that gets them.") }),
  run(image, { from, to }, facts) {
    const missing = [from, to].find((layer) => !image.layers[layer]);
    if (missing !== undefined) return failed(`Layer ${missing} does not exist`);
    if (from === to) return { ok: true, image };
    const copied = image.scenes.filter((cell) => cell.layer === from).map((cell) => ({ ...cell, layer: to }));
    return withLighting(image, facts, { scenes: [...image.scenes.filter((cell) => cell.layer !== to), ...copied] });
  },
};

export const setLayerLights: Operation<{ layer: number; cells: ReadonlyArray<{ led: number; effect: LightingEffect }> }> = {
  name: "set_layer_lights",
  description: "Replaces every light set per key on a layer, its colors and its status lights, with these: keys not given one show the firmware's lights and the layers below.",
  input: object({ layer: LAYER, cells: about(KEY_EFFECTS, "Each lit key's LED and its light.") }),
  run(image, { layer, cells }, facts) {
    if (!image.layers[layer]) return failed(`Layer ${layer} does not exist`);
    const painted = oneCellPerKey(cells.map((cell): LightingSceneCell => ({ layer, led_id: cell.led, effect: cell.effect })));
    return withLighting(image, facts, {
      scenes: [...image.scenes.filter((cell) => cell.layer !== layer), ...painted],
      rules: withoutStatusLights(image.runtimeConditionalScenes, layer),
    });
  },
};

export const setRules: Operation<{ rules: Rules }> = {
  name: "set_rules",
  description: "Replaces the whole condition rule table with these rules, in this order: later rules win keys they share.",
  input: object({ rules: about(list(RULE), "Every rule, top to bottom.") }),
  run(image, { rules }, facts) {
    return withLighting(image, facts, { rules: [...rules] });
  },
};

export const setConnectionKey: Operation<ConnectionKeyPreset> = {
  name: "set_connection_key",
  description: "Makes a key switch to a Bluetooth profile or to USB on a layer, with a status light that shows that connection's state.",
  input: exactly<ConnectionKeyPreset>()(
    object({
      layer: about(integer(0), "The layer the key is on."),
      row: about(integer(0), "The key's row."),
      col: about(integer(0), "The key's column."),
      led: about(integer(0), "The key's LED."),
      kind: about(
        anyOf(object({ type: literal("ble"), slot: about(integer(0), "The profile's slot, from 0.") }), object({ type: literal("usb") })),
        "A Bluetooth profile, or USB.",
      ),
    }),
  ),
  run(image, { layer, row, col, led, kind }, facts) {
    if (kind.type === "ble" && kind.slot >= facts.bleProfiles) return failed(noProfile(kind.slot, facts));
    const bound = withKeys(image, facts.cols, [{ layer, row, col, action: connectionKeyAction(kind) }]);
    if (typeof bound === "string") return failed(bound);
    const light: KeyLight = kind.type === "ble" ? { kind: "bluetooth", profile: kind.slot } : { kind: "usb" };
    return setKeyLight.run(bound, { layer, leds: [led], light }, facts);
  },
};

export const setBatteryBar: Operation<BatteryBarPreset> = {
  name: "set_battery_bar",
  description: "Makes keys a battery bar on a layer: they light one after the other as a half's battery fills. It replaces that half's battery lights on the layer.",
  input: exactly<BatteryBarPreset>()(
    object({
      layer: about(integer(0), "The layer the bar shows on."),
      node: about(integer(0), "Whose battery: 0 the keyboard or its left half, 1 the right half."),
      leds: about(list(LED, { min: MIN_BAR_SEGMENTS, max: MAX_BAR_SEGMENTS }), "The keys' LEDs, empty to full."),
      style: optional(about(choice(["bands", "stock"]), "bands: equal bands, amber and red when low. stock: the whole bar green, yellow or red.")),
    }),
  ),
  run(image, preset, facts) {
    if (!image.layers[preset.layer]) return failed(`Layer ${preset.layer} does not exist`);
    // Each key shows one status light: what a chosen key showed before goes.
    const cleared = preset.leds.reduce((rules, led) => withStatusLight(rules, preset.layer, led, null), image.runtimeConditionalScenes);
    try {
      return withLighting(image, facts, { rules: replaceBatteryBar(cleared, preset) });
    } catch (error) {
      return failed(reason(error));
    }
  },
};
