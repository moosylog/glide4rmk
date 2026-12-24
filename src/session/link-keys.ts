// A key of standard RMK's that the client reads as another one. Standard RMK
// keeps a sticky key (`Sticky(Action, profile)`) under the number the fork
// keeps `LayerModTap(layer, modifier, key)` under, the seventh kind of
// `KeyAction` (rmk-types/src/action/key_action.rs, standard RMK fa140731, the
// fork 5d818bf6), and the client speaks the fork's. On a keyboard on standard
// RMK such a key becomes `Unknown`, with what the client read, so it goes back
// as the bytes it came as; one the client cannot read says so.

import type { ComboDefinition as WireCombo, EncoderAction as WireEncoder, Fork as WireFork, KeyAction as WireKey, RynkClient } from "../vendor/rynk-wasm/rynk_wasm";
import type { ComboDefinition, EncoderAction, Fork, KeyAction } from "../model/wire";
import { UnreadableKeyError } from "./errors";
import { isUnsupportedError } from "./unsupported";

/** Whether the keyboard runs standard RMK, asked at most once. */
export type AsksFirmware = () => Promise<boolean>;

/** Standard RMK keeps no layer names; every fork build that has its own keys does (ADR 0130). */
export function asksFirmware(client: Pick<RynkClient, "get_layer_metadata">): AsksFirmware {
  let standard: Promise<boolean> | undefined;
  return () =>
    (standard ??= client.get_layer_metadata(0).then(
      () => false,
      (error: unknown) => {
        if (isUnsupportedError(error)) return true;
        standard = undefined; // a failed read is asked again
        throw error;
      },
    ));
}

export const isLayerModTap = (key: WireKey): key is Extract<WireKey, { LayerModTap: unknown }> => typeof key === "object" && "LayerModTap" in key;

/** `Sticky` of a key with modifiers (3) or of a layer with modifiers (5) is
 *  a byte longer than what it reads as, so written back it would be another key. */
const LONGER: ReadonlySet<number> = new Set([3, 5]);

function knownOrNot(key: WireKey): KeyAction {
  if (!isLayerModTap(key)) return key;
  if (LONGER.has(key.LayerModTap[0])) throw new UnreadableKeyError();
  return { Unknown: key.LayerModTap };
}

/** A key as the client takes it: one it did not know goes back as it was read. */
export const toWire = (key: KeyAction): WireKey => (typeof key === "object" && "Unknown" in key ? { LayerModTap: key.Unknown } : key);

export const encoderToWire = ({ clockwise, counter_clockwise }: EncoderAction): WireEncoder => ({ clockwise: toWire(clockwise), counter_clockwise: toWire(counter_clockwise) });

export const forkToWire = (fork: Fork): WireFork => ({
  ...fork,
  trigger: toWire(fork.trigger),
  negative_output: toWire(fork.negative_output),
  positive_output: toWire(fork.positive_output),
});

/** The app reads no combos from standard RMK (ADR 0130), so none holds a key it did not know. */
export const comboToWire = (combo: ComboDefinition) => combo as WireCombo;

/** The client's names for an answer whose bytes are not what it expects. */
const UNREAD = new Set(["ResponseDecodeError", "ResponseTrailingBytes"]);

/** Reads something that holds keys; on standard RMK, bytes that make no sense are a key the client cannot read. */
export async function readingKeys<T>(standard: AsksFirmware, read: () => Promise<T>): Promise<T> {
  try {
    return await read();
  } catch (error) {
    if (error instanceof Error && UNREAD.has(error.name) && (await standard())) throw new UnreadableKeyError({ cause: error });
    throw error;
  }
}

/** The keys read, each as this keyboard means it. */
export async function asKept(standard: AsksFirmware, keys: readonly WireKey[]): Promise<KeyAction[]> {
  return keys.some(isLayerModTap) && (await standard()) ? keys.map(knownOrNot) : [...keys];
}

export async function encoderAsKept(standard: AsksFirmware, read: () => Promise<WireEncoder>): Promise<EncoderAction> {
  const action = await readingKeys(standard, read);
  const [clockwise, counter_clockwise] = await asKept(standard, [action.clockwise, action.counter_clockwise]);
  return { clockwise, counter_clockwise };
}

export async function forkAsKept(standard: AsksFirmware, read: () => Promise<WireFork>): Promise<Fork> {
  const fork = await readingKeys(standard, read);
  const [trigger, negative_output, positive_output] = await asKept(standard, [fork.trigger, fork.negative_output, fork.positive_output]);
  return { ...fork, trigger, negative_output, positive_output };
}
