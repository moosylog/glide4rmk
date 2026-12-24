// What a key does, in parts, as GLIDE words it (core/zmk/hoverInfo.js): a
// behavior's name and description, then "when held", "when tapped" and so on,
// each part a few words and the value they send. Pure; always plain words, as
// GLIDE's Friendly tab (ADR 0115).

import type { Action, ComboDefinition, Fork, KeyAction, ModifierCombination, Morse, MorseProfileEntry, StateBits } from "../../model/action-types";
import { labelAt, type BehaviorLabels } from "../../model/behavior-labels";
import { forkDoubleTap } from "../../model/key-behavior";
import { slotsOf, TAP_PATTERN, HOLD_PATTERN } from "../../model/key-slots";
import { DEFAULT_TAP_HOLD_PROFILE, patternElements } from "../../model/morse";
import { same } from "../../model/deep-equal";
import { modifierText } from "../shared/keyface/modifiers";
import { actionLabel, hidLabel, layerRef, type LayerNames } from "../shared/labels";
import type { Os } from "../shared/preferences";
import { termFor } from "../shared/terms";

export interface PartsContext {
  os: Os;
  names: LayerNames;
  labels: BehaviorLabels;
  morse: readonly Morse[];
  morseProfiles: readonly MorseProfileEntry[];
  forks: readonly Fork[];
  /** How many Bluetooth profiles the keyboard has; 0 without Bluetooth. */
  bleProfiles: number;
  /** The board's own user actions, by id. */
  userActions: readonly { id: number; label: string }[];
}

export interface KeyPart {
  /** "when held", "1 tap" …; empty when there is nothing to tell apart. */
  caption: string;
  /** What kind of thing it sends; empty for a plain key. */
  word: string;
  /** What it sends; empty when the word says it all. */
  value: string;
}

export interface KeyParts {
  /** The behavior's name, when the key has one. */
  title: string;
  description: string;
  parts: KeyPart[];
}

const part = (caption: string, word: string, value = ""): KeyPart => ({ caption, word, value });
const only = (word: string, value = ""): KeyParts => ({ title: "", description: "", parts: [part("", word, value)] });

export const partText = (p: KeyPart): string => [p.word, p.value].filter(Boolean).join(" ");

const bluetooth = () => termFor("connect.bluetooth", "friendly");

/** The Bluetooth and board-own user actions, as "Bluetooth" and which. */
function userPart(id: number, context: PartsContext, caption: string): KeyPart {
  const ble = context.bleProfiles;
  if (id < ble) return part(caption, bluetooth(), `profile ${id}`);
  const own = context.userActions.find((item) => item.id === id)?.label;
  if (own) {
    const [group, ...rest] = own.split(" · ");
    return rest.length ? part(caption, group, rest.join(" ")) : part(caption, own);
  }
  const next = ["next profile", "previous profile", "clear bond"][id - ble];
  return ble > 0 && next ? part(caption, bluetooth(), next) : part(caption, `U${id}`);
}

/** One action: GLIDE's words for its kind, and the value. */
function actionPart(action: Action, context: PartsContext, caption = ""): KeyPart {
  const layer = (index: number) => layerRef(context.names, index, `Layer ${index}`);
  const key = () => part(caption, "", actionLabel(action, { os: context.os, names: context.names }));
  if (action === "No") return part(caption, "nothing");
  if (action === "TriLayerLower") return part(caption, "tri-layer lower");
  if (action === "TriLayerUpper") return part(caption, "tri-layer upper");
  if (typeof action === "string") return part(caption, action);
  if ("LayerOn" in action) return part(caption, "layer while held", layer(action.LayerOn));
  if ("LayerOnWithModifier" in action) {
    const [index, mods] = action.LayerOnWithModifier;
    return part(caption, "layer while held", `${layer(index)} with ${modifierText(mods, context.os)}`);
  }
  if ("LayerOff" in action) return part(caption, "turn off layer", layer(action.LayerOff));
  if ("LayerToggle" in action) return part(caption, "toggle layer", layer(action.LayerToggle));
  if ("LayerToggleOnly" in action) return part(caption, "switch to layer", layer(action.LayerToggleOnly));
  if ("OneShotLayer" in action) return part(caption, "layer for the next key", layer(action.OneShotLayer));
  if ("DefaultLayer" in action) return part(caption, "set default layer", layer(action.DefaultLayer));
  if ("PersistentDefaultLayer" in action) return part(caption, "set and save default layer", layer(action.PersistentDefaultLayer));
  if ("OneShotModifier" in action) return part(caption, "next key gets", modifierText(action.OneShotModifier, context.os));
  if ("OneShotKey" in action) return part(caption, "next key gets", hidLabel(action.OneShotKey, context.os));
  if ("TriggerMacro" in action) return part(caption, "macro", macroName(action.TriggerMacro, context));
  if ("Light" in action) return part(caption, termFor("pick.lighting", "technical"), action.Light);
  if ("KeyboardControl" in action) {
    const control = action.KeyboardControl;
    if (control.startsWith("Output")) return part(caption, "output", control);
    return part(caption, control.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase());
  }
  if ("User" in action) return userPart(action.User, context, caption);
  return key();
}

const macroName = (index: number, context: PartsContext) => labelAt(context.labels, "macros", index)?.name || `${termFor("kind.macro", "friendly")} ${index}`;

const MODS = [["ctrl", "Ctrl"], ["shift", "Shift"], ["alt", "Alt"], ["gui", "GUI"]] as const;

/** A fork's modifiers in words, each once ("Shift", not left and right). */
function modWords(mods: ModifierCombination, os: Os): string[] {
  return MODS.flatMap(([name]) => {
    if (!mods[`left_${name}`] && !mods[`right_${name}`]) return [];
    const one: ModifierCombination = { left_ctrl: false, left_shift: false, left_alt: false, left_gui: false, right_ctrl: false, right_shift: false, right_alt: false, right_gui: false };
    one[`left_${name}`] = true;
    return [modifierText(one, os)];
  });
}

const LEDS = [["caps_lock", "Caps Lock"], ["num_lock", "Num Lock"], ["scroll_lock", "Scroll Lock"], ["compose", "Compose"], ["kana", "Kana"]] as const;
const BUTTONS = ["left click", "right click", "middle click", "mouse 4", "mouse 5", "mouse 6", "mouse 7", "mouse 8"] as const;

/** When a fork applies, as GLIDE captions a mod-morph's second case. */
function forkCaption(fork: Fork, os: Os): string {
  const matched = (bits: StateBits) => ({
    held: [...modWords(bits.modifiers, os), ...BUTTONS.filter((_, i) => bits.mouse[`button${i + 1}` as keyof StateBits["mouse"]])],
    on: LEDS.filter(([led]) => bits.leds[led]).map(([, label]) => label),
  });
  const any = matched(fork.match_any);
  const none = matched(fork.match_none);
  const when = [any.held.length ? `${any.held.join(" or ")} held` : "", any.on.length ? `${any.on.join(" or ")} on` : ""].filter(Boolean).join(" or ");
  const unless = [none.held.length ? `${none.held.join(" or ")} is held` : "", none.on.length ? `${none.on.join(" or ")} is on` : ""].filter(Boolean).join(" or ");
  return `${when ? `with ${when}` : "otherwise"}${unless ? `, unless ${unless}` : ""}`;
}

/** A tap pattern's steps: "1 tap", "2 taps", "hold", "tap then hold". */
export function patternCaption(pattern: number): string {
  const elements = patternElements(pattern);
  const held = elements.at(-1) === "hold";
  const taps = elements.length - (held ? 1 : 0);
  if (elements.some((element, i) => element === "hold" && i < elements.length - 1)) return elements.join(" then ");
  if (!held) return taps === 1 ? "1 tap" : `${taps} taps`;
  if (taps === 0) return "hold";
  return taps === 1 ? "tap then hold" : `${taps} taps then hold`;
}

function tapHoldTitle(profile: number, hold: Action, context: PartsContext): { title: string; description: string } {
  const entry = profile === DEFAULT_TAP_HOLD_PROFILE ? undefined : context.morseProfiles.find((candidate) => candidate.index === profile);
  if (entry) return { title: entry.name, description: labelAt(context.labels, "profiles", profile)?.description ?? "" };
  const kind = typeof hold === "object" && "Modifier" in hold ? "Mod-tap" : typeof hold === "object" && ("LayerOn" in hold || "LayerOnWithModifier" in hold) ? "Layer-tap" : termFor("behavior.tapHold", "technical");
  return { title: kind, description: "" };
}

/** The parts of the binding itself, its forks aside. */
function ownParts(action: KeyAction, context: PartsContext, doubleTap: Action | null): KeyParts {
  if (action === "No") return only("nothing");
  if (action === "Transparent") return only("nothing of its own (uses the key below it on the previous layer)");
  if ("Unknown" in action) return only(termFor("keys.unknown", "friendly"));
  if ("LayerModTap" in action) {
    const [layer, modifier, tap] = action.LayerModTap;
    return {
      title: "Layer-tap",
      description: "",
      parts: [part("when held", "layer while held", `${layerRef(context.names, layer, `Layer ${layer}`)} with ${hidLabel(modifier, context.os)}`), part("when tapped", "", hidLabel(tap, context.os))],
    };
  }
  if ("TapHold" in action) {
    const [tap, hold, profile] = action.TapHold;
    const parts = [actionPart(hold, context, "when held"), actionPart(tap, context, "when tapped")];
    if (doubleTap !== null) parts.push(actionPart(doubleTap, context, "when pressed twice"));
    return { ...tapHoldTitle(profile, hold, context), parts };
  }
  if ("Morse" in action) {
    const entry = context.morse[action.Morse];
    const label = labelAt(context.labels, "morse", action.Morse);
    const title = label?.name || `${termFor("kind.morse", "friendly")} ${action.Morse}`;
    const description = label?.description ?? "";
    const actions = [...(entry?.actions ?? [])].sort(([a], [b]) => a - b);
    // A double tap made by a fork reads as the key editor's slots do.
    if (doubleTap !== null) {
      const at = (pattern: number) => actions.find(([candidate]) => candidate === pattern)?.[1];
      const hold = at(HOLD_PATTERN);
      const tap = at(TAP_PATTERN);
      const parts = [
        ...(hold === undefined ? [] : [actionPart(hold, context, "when held")]),
        ...(tap === undefined ? [] : [actionPart(tap, context, "when tapped")]),
        actionPart(doubleTap, context, "when pressed twice"),
      ];
      return { title, description, parts };
    }
    const slots = slotsOf(action, context.morse);
    if (slots.kind === "slots" && slots.hold !== null && slots.doubleTap === null) {
      return { title, description, parts: [actionPart(slots.hold, context, "when held"), actionPart(slots.tap, context, "when tapped")] };
    }
    return { title, description, parts: actions.map(([pattern, step]) => actionPart(step, context, patternCaption(pattern))) };
  }
  const single = "Single" in action ? action.Single : action.Tap;
  if (typeof single === "object" && "TriggerMacro" in single) {
    const label = labelAt(context.labels, "macros", single.TriggerMacro);
    return { title: macroName(single.TriggerMacro, context), description: label?.description ?? "", parts: [] };
  }
  const one = actionPart(single, context);
  // A plain key is "when tapped", as GLIDE's &kp.
  if (!one.word) one.caption = "when tapped";
  return { title: "", description: "", parts: [one] };
}

/** What a key does, with the forks it triggers: "normally" and "with Shift held". */
export function keyParts(action: KeyAction, context: PartsContext): KeyParts {
  const slots = slotsOf(action, context.morse);
  const tap = slots.kind === "slots" ? slots.tap : null;
  const double = tap === null ? null : forkDoubleTap(action, tap, context.forks);
  const forks = action === "No" || action === "Transparent" ? [] : context.forks.flatMap((fork, index) => (index !== double?.fork && same(fork.trigger, action) ? [{ fork, index }] : []));
  const base = ownParts(action, context, double?.action ?? null);
  if (!forks.length) return base;

  const [first] = forks;
  const label = labelAt(context.labels, "forks", first.index);
  const normal = first.fork.negative_output;
  const normally = same(normal, action) ? base : ownParts(normal, context, null);
  const lone = (parts: KeyParts, caption: string): KeyPart[] =>
    parts.parts.length === 1 ? [{ ...parts.parts[0], caption }] : parts.parts.length ? parts.parts : [part(caption, parts.title)];
  return {
    title: base.title || label?.name || `${termFor("kind.fork", "friendly")} ${first.index}`,
    description: base.description || (label?.description ?? ""),
    parts: [...lone(normally, "normally"), ...forks.flatMap(({ fork }) => lone(ownParts(fork.positive_output, context, null), forkCaption(fork, context.os)))],
  };
}

/** One line: "when held Esc, when tapped A", "toggle layer Meeting". */
export function whatLine({ title, parts }: KeyParts): string {
  return parts.map((p) => (p.caption && parts.length > 1 ? `${p.caption} ${partText(p)}` : partText(p))).join(", ") || title;
}

/** A combo's keys and what they do, its keys named by the caller. */
export function comboWhat(combo: ComboDefinition, context: PartsContext, where: (row: number, col: number) => string): { keys: string; what: string } {
  const what = (action: KeyAction) => whatLine(keyParts(action, context));
  return "Positions" in combo
    ? { keys: combo.Positions.positions.map((at) => where(at.row, at.col)).join(" + "), what: what(combo.Positions.output) }
    : { keys: combo.Actions.actions.map(what).join(" + "), what: what(combo.Actions.output) };
}
