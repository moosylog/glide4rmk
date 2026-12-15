// The bytes a macro takes of the keyboard's macro buffer, worked out here
// rather than asked of the file converter, so the keyboard's path never loads
// it (todo 77). RMK keeps a macro as the postcard encoding of its ops back to
// back behind their length (rmk-types keyboard_macros.rs, `Macro`): an enum is
// its variant's position as a varint, then what it holds; a u8 is one byte; a
// u16 a varint; modifiers one byte. Checked against the converter for every
// key and action in src/config/macro-size.test.ts. Pure.

import { HID_CODES } from "./hid-codes";
import type { Action, HidKeyCode, MacroOp } from "./wire";

/** Bytes postcard writes for an unsigned number: seven bits a byte. */
const varint = (value: number): number => (value < 0x80 ? 1 : value < 0x4000 ? 2 : 3);

/** One byte: a u8, modifiers, or a variant of an enum with fewer than 128. */
const BYTE = (): number => 1;

/** A HID key is its place in RMK's list, which runs past 128. */
const hid = (code: HidKeyCode): number => varint(HID_CODES.indexOf(code));

type HeldAction = Exclude<Action, string>;
type TagsOf<A> = A extends unknown ? keyof A : never;
type ActionTag = TagsOf<HeldAction>;
type Held<T extends ActionTag> = Extract<HeldAction, Record<T, unknown>>[T];

/** What each action holds after its tag; an action RMK adds fails the typecheck here. */
const HOLDS: { [T in ActionTag]: (held: Held<T>) => number } = {
  Key: (code) => 1 + ("Hid" in code ? hid(code.Hid) : 1),
  Modifier: BYTE,
  KeyWithModifier: ([code]) => hid(code) + 1,
  LayerOn: BYTE,
  LayerOnWithModifier: () => 2,
  LayerOff: BYTE,
  LayerToggle: BYTE,
  DefaultLayer: BYTE,
  LayerToggleOnly: BYTE,
  TriggerMacro: BYTE,
  OneShotLayer: BYTE,
  OneShotModifier: BYTE,
  OneShotKey: hid,
  Light: BYTE,
  KeyboardControl: BYTE,
  Special: BYTE,
  User: BYTE,
  PersistentDefaultLayer: BYTE,
  Unicode: varint,
  Steno: BYTE,
};

function held<T extends ActionTag>(tag: T, value: Held<T>): number {
  return HOLDS[tag](value);
}

/** An action's bytes: its tag, then what it holds ("No" and the tri-layer keys hold nothing). */
function actionSize(action: Action): number {
  if (typeof action === "string") return 1;
  const [[tag, value]] = Object.entries(action) as [[ActionTag, never]];
  return 1 + held(tag, value);
}

function opSize(op: MacroOp): number {
  if (op === "PauseForRelease") return 1;
  if ("Tap" in op) return 1 + actionSize(op.Tap);
  if ("Press" in op) return 1 + actionSize(op.Press);
  if ("Release" in op) return 1 + actionSize(op.Release);
  if ("Delay" in op) return 1 + varint(op.Delay);
  if ("Char" in op) return 2;
  const unknown: never = op;
  throw new Error(`a macro step RMK added: ${JSON.stringify(unknown)}`);
}

/** Bytes a macro occupies in RMK's shared macro buffer, its length included
 *  (moergo-config's `macro_storage_size`: one byte of length below 0x80, else two). */
export function macroStorageSize(ops: readonly MacroOp[]): number {
  const bytes = ops.reduce((sum, op) => sum + opSize(op), 0);
  return bytes + (bytes < 0x80 ? 1 : 2);
}
