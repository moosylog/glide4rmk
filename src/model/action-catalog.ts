// The curated system and lighting actions exposed by RMK, with plain-language
// labels, hints, and danger flags: companion to `model/hid-codes.ts`, shared by
// the key pickers, action editor, and non-screen callers. And every action a
// key can hold as JSON Schema (ADR 0078): the one source of what an action is
// for a caller that is not TypeScript, checked by the compiler against the
// wire types, so an action RMK adds fails the typecheck here. Pure.

import type { KeyboardAction, LightAction } from "./action-types";
import type { Action, ConsumerKey, HidKeyCode, KeyAction, KeyCode, ModifierCombination, ModifierKey, SpecialKey, StenoKey, SystemControlKey } from "./wire";
import { HID_CODES } from "./hid-codes";
import { about, anyOf, choice, exactly, flag, integer, named, object, tagged, text, tuple, type Schema } from "./schema";

export interface SystemActionEntry {
  readonly id: KeyboardAction;
  readonly label: string;
  readonly hint: string;
  readonly danger?: boolean;
}

export interface LightActionEntry {
  readonly id: LightAction;
  readonly label: string;
  readonly hint: string;
}

/** System control actions, curated with plain-language hints. ClearEeprom is
 *  intentionally omitted: one press wipes everything the keyboard stores. */
export const SYSTEM_ACTIONS = [
  { id: "OutputUsb", label: "Output · USB", hint: "Prefer typing over USB" },
  { id: "OutputBluetooth", label: "Output · Bluetooth", hint: "Prefer typing over BLE" },
  { id: "ComboToggle", label: "Combos · toggle", hint: "Enable/disable combo processing" },
  { id: "ComboOn", label: "Combos · on", hint: "Enable combo processing" },
  { id: "ComboOff", label: "Combos · off", hint: "Disable combo processing" },
  { id: "CapsWordToggle", label: "Caps Word", hint: "Capitalize until the next word break" },
  { id: "Bootloader", label: "Bootloader", hint: "Reboot into flashing mode", danger: true },
  { id: "Reboot", label: "Reboot", hint: "Restart the keyboard", danger: true },
] as const satisfies readonly SystemActionEntry[];

/** Every lighting action currently exposed by the generated RMK protocol. */
export const LIGHT_ACTIONS = [
  { id: "BacklightOn", label: "Output on", hint: "Select the always-on output policy" },
  { id: "BacklightOff", label: "Output off", hint: "Select the always-off output policy" },
  { id: "BacklightToggle", label: "Output toggle", hint: "Toggle all composed lighting" },
  { id: "OutputModeCycle", label: "Output policy cycle", hint: "Cycle always on, always off, and powered-only" },
  { id: "BacklightDown", label: "Output brightness −", hint: "Dim all composed lighting" },
  { id: "BacklightUp", label: "Output brightness +", hint: "Brighten all composed lighting" },
  { id: "BacklightStep", label: "Output brightness step", hint: "Advance brightness, wrapping at the top" },
  { id: "BacklightToggleBreathing", label: "Background breathing toggle", hint: "Switch the standard background between solid and breathing" },
  { id: "RgbTog", label: "Background toggle", hint: "Enable or disable the background source" },
  { id: "RgbModeForward", label: "Effect →", hint: "Next extension effect or background mode" },
  { id: "RgbModeReverse", label: "Effect ←", hint: "Previous extension effect or background mode" },
  { id: "RgbHui", label: "Palette / hue +", hint: "Next extension palette or raise background hue" },
  { id: "RgbHud", label: "Palette / hue −", hint: "Previous extension palette or lower background hue" },
  { id: "RgbSai", label: "Saturation +", hint: "Raise background saturation" },
  { id: "RgbSad", label: "Saturation −", hint: "Lower background saturation" },
  { id: "RgbVai", label: "Effect brightness +", hint: "Raise extension or background brightness" },
  { id: "RgbVad", label: "Effect brightness −", hint: "Lower extension or background brightness" },
  { id: "RgbSpi", label: "Effect speed +", hint: "Speed up extension or background animation" },
  { id: "RgbSpd", label: "Effect speed −", hint: "Slow down extension or background animation" },
  { id: "RgbModePlain", label: "Mode · plain", hint: "Select the standard solid background" },
  { id: "RgbModeBreathe", label: "Mode · breathe", hint: "Select the standard breathing background" },
  { id: "RgbModeRainbow", label: "Mode · rainbow", hint: "Select rainbow when the installed extension supports it" },
  { id: "RgbModeSwirl", label: "Mode · swirl", hint: "Select swirl when the installed extension supports it" },
  { id: "RgbModeSnake", label: "Mode · snake", hint: "Select snake when the installed extension supports it" },
  { id: "RgbModeKnight", label: "Mode · knight", hint: "Select knight when the installed extension supports it" },
  { id: "RgbModeXmas", label: "Mode · Xmas", hint: "Select Xmas when the installed extension supports it" },
  { id: "RgbModeGradient", label: "Mode · gradient", hint: "Select gradient when the installed extension supports it" },
  { id: "RgbModeRgbtest", label: "Mode · RGB test", hint: "Select RGB test when the installed extension supports it" },
  { id: "RgbModeTwinkle", label: "Mode · twinkle", hint: "Select twinkle when the installed extension supports it" },
] as const satisfies readonly LightActionEntry[];

// A lighting action RMK adds and this catalog lacks fails the typecheck here.
type MissingLightAction = Exclude<LightAction, (typeof LIGHT_ACTIONS)[number]["id"]>;
const allLightActionsCataloged: [MissingLightAction] extends [never] ? true : MissingLightAction = true;
void allLightActionsCataloged;

/* ---- every action as JSON Schema (ADR 0078) -------------------------------- */

/** Every keyboard-control action; the pickers offer `SYSTEM_ACTIONS`, a caller may name any. */
const KEYBOARD_ACTIONS = [
  "Bootloader", "Reboot", "ClearEeprom", "ComboOn", "ComboOff", "ComboToggle", "CapsWordToggle",
  "OutputUsb", "OutputBluetooth", "UnicodeModeCycle", "MaintenanceModeToggle", "CtrlGuiSwapToggle",
] as const;
const SPECIAL_KEYS = ["GraveEscape", "Repeat"] as const;
const MODIFIER_KEYS = ["LCtrl", "LShift", "LAlt", "LGui", "RCtrl", "RShift", "RAlt", "RGui"] as const;
const SYSTEM_CONTROL_KEYS = ["No", "PowerDown", "Sleep", "WakeUp", "Restart"] as const;
const CONSUMER_KEYS = [
  "No", "SnapShot", "BrightnessUp", "BrightnessDown", "Play", "Pause", "Record", "FastForward", "Rewind", "NextTrack",
  "PrevTrack", "StopPlay", "Eject", "RandomPlay", "Repeat", "StopEject", "PlayPause", "Mute", "VolumeIncrement",
  "VolumeDecrement", "Reserved", "Email", "Calculator", "LocalBrowser", "Lock", "ControlPanel", "Assistant", "New",
  "Open", "Close", "Exit", "Maximize", "Minimize", "Save", "Print", "Properties", "Undo", "Copy", "Cut", "Paste",
  "SelectAll", "Find", "Search", "Home", "Back", "Forward", "Stop", "Refresh", "Bookmarks", "NextKeyboardLayoutSelect",
  "DesktopShowAllWindows", "AcSoftKeyLeft", "Redo", "BrightnessMinimum", "BrightnessMaximum", "BrightnessAuto",
] as const;
const STENO_KEYS = [
  "S1", "T", "K", "P", "W", "H", "R", "A", "O", "STAR1", "RE", "RU", "RF", "RR", "RP", "RB", "RL", "RG", "RT", "RS", "RD",
  "RZ", "NUM1", "S2", "STAR2", "STAR3", "STAR4", "NUM2", "NUM3", "NUM4", "NUM5", "NUM6", "NUM7", "NUM8", "NUM9", "NUMA",
  "NUMB", "NUMC", "X1", "X2", "X3", "X4", "X5", "X6", "X7", "X8", "X9", "X10", "X11", "X12", "X13", "X14", "X15", "X16",
  "X17", "X18", "X19", "X20", "X21", "X22", "X23", "X24", "X25", "X26",
] as const;

const layer = about(integer(0), "A layer's slot, from 0.");

export const HID_KEY = named("HidKeyCode", about(exactly<HidKeyCode>()(choice(HID_CODES)), "A key on the keyboard page of USB HID, by name: A, Kc1, Enter, LShift …"));

export const MODIFIERS = named(
  "ModifierCombination",
  about(
    exactly<ModifierCombination>()(
      object({
        left_ctrl: flag(), left_shift: flag(), left_alt: flag(), left_gui: flag(),
        right_ctrl: flag(), right_shift: flag(), right_alt: flag(), right_gui: flag(),
      }),
    ),
    "Which modifiers are held, each true or false.",
  ),
);

export const KEY_CODE = named(
  "KeyCode",
  about(
    exactly<KeyCode>()(
      tagged({
        Hid: HID_KEY,
        Consumer: about(exactly<ConsumerKey>()(choice(CONSUMER_KEYS)), "A media, app or brightness key (the consumer page)."),
        SystemControl: about(exactly<SystemControlKey>()(choice(SYSTEM_CONTROL_KEYS)), "A power key (the system page)."),
      }),
    ),
    "What a key sends: a keyboard key, a media key or a power key.",
  ),
);

/** One action: what a key does when it is pressed, a macro's step, a morse pattern's result. */
export const ACTION = named(
  "Action",
  about(
    exactly<Action>()(
      anyOf(
        choice(["No", "TriLayerLower", "TriLayerUpper"]),
        tagged({
          Key: KEY_CODE,
          Modifier: MODIFIERS,
          KeyWithModifier: tuple(HID_KEY, MODIFIERS),
          LayerOn: layer,
          LayerOnWithModifier: tuple(layer, MODIFIERS),
          LayerOff: layer,
          LayerToggle: layer,
          DefaultLayer: layer,
          LayerToggleOnly: layer,
          TriggerMacro: about(integer(0), "A macro's slot."),
          OneShotLayer: layer,
          OneShotModifier: MODIFIERS,
          OneShotKey: HID_KEY,
          Light: about(exactly<LightAction>()(choice(LIGHT_ACTIONS.map(({ id }) => id))), "A lighting control."),
          KeyboardControl: about(exactly<KeyboardAction>()(choice(KEYBOARD_ACTIONS)), "A keyboard control: output, combos, Caps Word, reboot …"),
          Special: exactly<SpecialKey>()(choice(SPECIAL_KEYS)),
          User: about(integer(0), "A board's own action; on MoErgo boards 0–4 switch to that Bluetooth profile."),
          PersistentDefaultLayer: layer,
          Unicode: about(integer(0), "A Unicode code point to type."),
          Steno: exactly<StenoKey>()(choice(STENO_KEYS)),
        }),
      ),
    ),
    'One action: "No" for nothing, or an object of one field naming what it does, such as { "Key": { "Hid": "A" } } or { "LayerOn": 2 }.',
  ),
);

/** A key's action, with what names a tap-hold's timing profile: its slot, or (for an operation's input) its name too. */
function keyAction<P>(profile: Schema<P>) {
  return anyOf(
    choice(["No", "Transparent"]),
    tagged({
      Single: ACTION,
      Tap: ACTION,
      TapHold: about(tuple(ACTION, ACTION, profile), "[tap action, hold action, timing profile]."),
      Morse: about(integer(0), "A tap pattern's slot."),
      LayerModTap: about(tuple(layer, exactly<ModifierKey>()(choice(MODIFIER_KEYS)), HID_KEY), "[layer while held, modifier, key on tap]."),
      Unknown: about(
        tuple(integer(0), exactly<ModifierKey>()(choice(MODIFIER_KEYS)), HID_KEY),
        "A key of standard RMK's that GLIDE4RMK does not know, as it was read: leave it, copy it or replace it, but do not make one.",
      ),
    }),
  );
}

const KEY_ACTION_WORDS =
  'What a key does: "No", "Transparent" (the layer below shows), or one of Single, Tap, TapHold, Morse and LayerModTap, such as { "Single": { "Key": { "Hid": "A" } } }.';

/** A key's action, as the keyboard stores it. */
export const KEY_ACTION = named("KeyAction", about(exactly<KeyAction>()(keyAction(about(integer(0), "The timing profile's slot."))), KEY_ACTION_WORDS));

/** A key's action as a caller may give it: a tap-hold's timing profile by its slot or by its name. */
export const KEY_ACTION_INPUT = named(
  "KeyActionInput",
  about(keyAction(about(anyOf(integer(0), text()), "The timing profile: its slot, or its name.")), KEY_ACTION_WORDS),
);
