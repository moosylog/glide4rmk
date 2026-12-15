// What each kind of stored item holds, as JSON Schema (ADR 0078): an encoder's
// actions, a combo, a tap pattern, a fork, a macro, a timing profile, a light,
// a rule. The item records (sync/kinds) name theirs, the operations' inputs and
// the read-only queries use them, and a pasted clip or a Flow's value is
// checked against them, whole (ADR 0044). The compiler checks each against the
// wire type it describes. Actions are in model/action-catalog.ts. Pure.

import { ACTION, KEY_ACTION, MODIFIERS } from "./action-catalog";
import type { Rule } from "./lighting/rules";
import { about, anyOf, choice, exactly, fits, flag, integer, list, maybe, named, object, optional, tagged, text, tuple } from "./schema";
import type {
  ComboDefinition,
  EncoderAction,
  Fork,
  LightingEffect,
  LightingRgb8,
  LightingSceneCell,
  MacroOp,
  MatrixPosition,
  Morse,
  MorseHoldTriggerPosition,
  MorseProfile,
  MorseProfileEntry,
} from "./wire";

const count = integer(0);
const u8 = integer(0, 0xff);
const u16 = integer(0, 0xffff);
const u32 = integer(0, 0xffffffff);
const layerMask = about(u32, "The layers it works on, one bit per layer (bit 0 is layer 0).");

export const ENCODER_ACTION = named(
  "EncoderAction",
  about(exactly<EncoderAction>()(object({ clockwise: KEY_ACTION, counter_clockwise: KEY_ACTION })), "What turning a knob does, each way."),
);

export const POSITION = named("MatrixPosition", about(exactly<MatrixPosition>()(object({ row: u8, col: u8 })), "A key by its row and column in the keyboard's matrix."));

export const COMBO = named(
  "Combo",
  about(
    exactly<ComboDefinition>()(
      tagged({
        Actions: object({ actions: about(list(KEY_ACTION), "The keys pressed together, by what they do."), output: KEY_ACTION, layers: layerMask }),
        Positions: object({ positions: about(list(POSITION), "The keys pressed together, by their place."), output: KEY_ACTION, layers: layerMask }),
      }),
    ),
    "Keys pressed together and what they do then; an empty list is an empty slot.",
  ),
);

const MILLIS = about(u16, "Milliseconds.");

export const MORSE_PROFILE = named(
  "TimingProfile",
  about(
    exactly<MorseProfile>()(
      object({
        unilateral_tap: maybe(flag()),
        opposite_hand_hold: maybe(flag()),
        enable_flow_tap: maybe(flag()),
        mode: maybe(choice(["Normal", "PermissiveHold", "HoldOnOtherPress", "TapUnlessInterrupted"])),
        hold_timeout_ms: maybe(MILLIS),
        gap_timeout_ms: maybe(MILLIS),
        quick_tap_timeout_ms: maybe(MILLIS),
        retro_tap: maybe(flag()),
        prior_idle_time_ms: maybe(MILLIS),
        hold_trigger_on_release: maybe(flag()),
      }),
    ),
    "How a tap-hold decides between tap and hold, and its timing; a field left out follows the keyboard's default.",
  ),
);

export const MORSE_PROFILE_ENTRY = named(
  "TimingProfileEntry",
  about(exactly<MorseProfileEntry>()(object({ index: integer(0), name: text(32), profile: MORSE_PROFILE })), "A named timing profile in its slot."),
);

export const MORSE = named(
  "TapPattern",
  about(
    exactly<Morse>()(
      object({
        profile: MORSE_PROFILE,
        actions: about(list(tuple(integer(1, 0xffff), ACTION)), "[pattern, action] pairs: the pattern's bits are its taps and holds."),
      }),
    ),
    "A tap pattern (morse, tap dance): what a key does for each pattern of taps and holds; no pairs is an empty slot.",
  ),
);

const LEDS = object({ num_lock: flag(), caps_lock: flag(), scroll_lock: flag(), compose: flag(), kana: flag() });
const MOUSE = object({ button1: flag(), button2: flag(), button3: flag(), button4: flag(), button5: flag(), button6: flag(), button7: flag(), button8: flag() });
const STATE_BITS = about(object({ modifiers: MODIFIERS, leds: LEDS, mouse: MOUSE }), "Held modifiers, lit LEDs and held mouse buttons.");

export const FORK = named(
  "Fork",
  about(
    exactly<Fork>()(
      object({
        trigger: about(KEY_ACTION, "The key action it replaces."),
        negative_output: about(KEY_ACTION, "What it does when the state does not match."),
        positive_output: about(KEY_ACTION, "What it does when it matches."),
        match_any: about(STATE_BITS, "It matches when any of these is held or lit…"),
        match_none: about(STATE_BITS, "…and none of these."),
        kept_modifiers: about(MODIFIERS, "Modifiers that stay held for the output."),
        bindable: flag(),
        layers: layerMask,
      }),
    ),
    "A key that does something else while certain modifiers, LEDs or buttons are held or lit.",
  ),
);

export const MACRO_OP = named(
  "MacroStep",
  about(
    exactly<MacroOp>()(
      anyOf(
        choice(["PauseForRelease"]),
        tagged({ Tap: ACTION, Press: ACTION, Release: ACTION, Delay: about(u16, "Milliseconds to wait."), Char: about(integer(0, 0x10ffff), "A character to type, by code point.") }),
      ),
    ),
    "One step of a macro: tap, press or release an action, wait, type a character, or wait for the key's release.",
  ),
);

/** A macro: its steps, at least one. */
export const MACRO = about(list(MACRO_OP, { min: 1 }), "A macro's steps, in order.");

export const RGB = named("Rgb", about(exactly<LightingRgb8>()(object({ r: u8, g: u8, b: u8 })), "A colour: red, green and blue from 0 to 255."));

export const LIGHTING_EFFECT = named(
  "LightEffect",
  about(
    exactly<LightingEffect>()(
      tagged({
        Solid: object({ color: RGB }),
        Blink: object({ color: RGB, period_ms: count, phase_ms: count, duty: count }),
        Breathe: object({ color: RGB, period_ms: count, phase_ms: count, step_ms: count }),
      }),
    ),
    "A key's light: a colour, steady, blinking or breathing.",
  ),
);

const LED = about(integer(0), "A key's LED.");

export const SCENE_CELL = named(
  "LayerLight",
  about(exactly<LightingSceneCell>()(object({ layer: integer(0), led_id: LED, effect: LIGHTING_EFFECT })), "A key's light while a layer is on."),
);

const MAYBE_FLAG = maybe(flag());

/** A condition rule: a key's light while its conditions hold. */
export const RULE = named(
  "LightRule",
  about(
    exactly<Rule>()(
      object({
        cell: object({
          conditions: object({
            layer: maybe(object({ layer: integer(0), active: flag() })),
            battery: maybe(
              object({
                node: about(integer(0), "Whose battery: 0 the keyboard or its left half, 1 the right."),
                min_level: maybe(count),
                max_level: maybe(count),
                charge: choice(["Any", "Charging", "Discharging", "Unknown"]),
              }),
            ),
            output_mode: maybe(choice(["AlwaysOn", "AlwaysOff", "PoweredOnly"])),
          }),
          led_id: LED,
          effect: LIGHTING_EFFECT,
        }),
        connection: maybe(
          object({
            transport: maybe(choice(["Usb", "Ble", "NoneActive"])),
            profile: maybe(integer(0)),
            ble_state: maybe(choice(["Advertising", "Connected", "Inactive"])),
            bonded: maybe(object({ slot: integer(0), bonded: flag() })),
            usb_connected: MAYBE_FLAG,
          }),
        ),
        effects: maybe(object({ enabled: flag() })),
        layers: maybe(object({ active: about(u32, "Layers that must be on, one bit each."), inactive: about(u32, "Layers that must be off, one bit each.") })),
        indicators: maybe(object({ num_lock: MAYBE_FLAG, caps_lock: MAYBE_FLAG, scroll_lock: MAYBE_FLAG })),
        maintenance: optional(object({ unlocked: flag() })),
        split_transport: optional(object({ link: maybe(choice(["Wired", "Ble"])), force: maybe(choice(["Auto", "Wired", "Ble"])) })),
        unknown_predicates: optional(about(list(object({ tag: count, body: list(count) })), "A newer firmware's conditions, kept as they are.")),
      }),
    ),
    "A key's light while its conditions hold (a layer, the battery, the connection, a lock key …); a condition left out always holds.",
  ),
);

export const HOLD_TRIGGER_POSITION = named(
  "HoldTriggerKey",
  about(exactly<MorseHoldTriggerPosition>()(object({ profile: integer(0), row: u8, col: u8 })), "A key that can make a tap-hold of a profile a hold."),
);

/* ---- a clip or a Flow's value, checked whole (ADR 0044) --------------------- */

export const isKeyAction = (value: unknown): boolean => fits(KEY_ACTION, value);
export const isEncoderAction = (value: unknown): boolean => fits(ENCODER_ACTION, value);
export const isComboDefinition = (value: unknown): boolean => fits(COMBO, value);
export const isMorseProfile = (value: unknown): boolean => fits(MORSE_PROFILE, value);
export const isFork = (value: unknown): boolean => fits(FORK, value);
export const isMacroOps = (value: unknown): boolean => fits(MACRO, value);
export const isLightingEffect = (value: unknown): boolean => fits(LIGHTING_EFFECT, value);

/** A tap pattern with at least one pattern: an empty one is no behavior to paste. */
export const isMorse = (value: unknown): boolean => fits(MORSE, value) && (value as Morse).actions.length > 0;
