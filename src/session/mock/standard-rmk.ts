// A simulated board on standard RMK (github.com/rmk-rs/rmk): it answers the
// commands standard RMK's Rynk has and refuses every other one as its firmware
// does. Standard RMK and the fork GLIDE4RMK's boards run both call themselves
// Rynk 0.3, so only the refusals tell them apart.
//
// Taken from standard RMK at fa140731 (2026-12-24): the command table in
// rmk-types/src/protocol/rynk/command.rs, what an unknown command and a locked
// one answer in rmk/src/host/rynk/mod.rs. The weekly RMK watch
// (.github/workflows/rmk-watch.yml) says when that table changes.

import { knownToStandardRmk } from "../../model/standard-rmk";
import { LockedError } from "../errors";
import type { RynkSession } from "../types";
import { latency } from "./latency";
import type { BoardSpec } from "./spec";

/** What the firmware answers a request it does not serve, as the client reports it. */
type Refusal = "UnknownCmd" | "Locked" | "Malformed";

function refusal(reason: Refusal): Error {
  const error = new Error(`device rejected ${reason}`);
  error.name = "Rejected";
  return error;
}

const refuse = (reason: Refusal) => () => latency<never>(() => { throw refusal(reason); });

/** The calls that need a command only the fork has. */
const UNKNOWN = {
  device: [
    "buildInfo", "modifierState", "splitCentralLatency", "setSplitCentralLatency", "maintenanceMode",
    "splitTransport", "autoSwitchTransport", "setAutoSwitchTransport", "clearAllBleProfiles",
  ],
  keymap: ["getLayerMetadata", "setLayerMetadata"],
  // GetCombo and SetCombo exist, but keep a combo's layer in another shape; the app speaks GetComboDefinition.
  combos: ["readAll", "set"],
  behavior: [
    "options", "setOptions", "profiles", "setProfile", "deleteProfile", "holdTriggerPositions", "setHoldTriggerPositions",
    "autoMouseLayers", "setAutoMouseLayers",
  ],
  pointing: ["capabilities", "get", "set"],
} as const satisfies { [G in keyof RynkSession]?: readonly (keyof RynkSession[G])[] };

/** The calls standard RMK keeps locked until the keyboard's unlock keys are held. */
const LOCKED = ["matrixState", "resetStorage", "clearBleProfile"] as const satisfies readonly (keyof RynkSession["device"])[];

/** Leaves a simulated session only what standard RMK answers. */
export function answerStandardOnly(session: Pick<RynkSession, keyof typeof UNKNOWN | "morse" | "forks" | "macros">): void {
  for (const [group, names] of Object.entries(UNKNOWN)) {
    const ops = session[group as keyof typeof UNKNOWN] as unknown as Record<string, unknown>;
    for (const name of names) ops[name] = refuse("UnknownCmd");
  }
  const { device, keymap, morse, forks, macros } = session;
  for (const name of LOCKED) device[name] = refuse("Locked");
  // A jump to the bootloader gets no answer, so the link asks for the lock first
  // (link-session.ts). The other half's jump is a command standard RMK lacks.
  device.rebootToBootloader = async (target = { kind: "central" }) => {
    if (target.kind !== "central") await refuse("UnknownCmd")();
    throw new LockedError();
  };
  // As the link reads it without GetLayerState (link-keymap.ts, readLayerState).
  keymap.layerState = async () => {
    const [defaultLayer, current] = await Promise.all([keymap.defaultLayer(), keymap.currentLayer()]);
    return { defaultLayer, activeLayers: [...new Set([defaultLayer, current])], complete: false };
  };
  // A key only the fork knows does not decode there: nothing of the request is stored.
  const onlyKnown = <A extends unknown[]>(write: (...args: A) => Promise<void>) =>
    async (...args: A): Promise<void> => (knownToStandardRmk(args) ? write(...args) : refuse("Malformed")());
  keymap.setKey = onlyKnown(keymap.setKey);
  keymap.setRows = onlyKnown(keymap.setRows);
  keymap.replaceAll = onlyKnown(keymap.replaceAll);
  keymap.setEncoder = onlyKnown(keymap.setEncoder);
  morse.set = onlyKnown(morse.set);
  forks.set = onlyKnown(forks.set);
  macros.write = onlyKnown(macros.write);
}

/** A board as standard RMK would run it: no lighting and no pointing over Rynk. */
export function onStandardRmk(board: BoardSpec): BoardSpec {
  const { pointingConfig: _, ...spec } = board;
  return { ...spec, standardRmk: true, capabilities: { ...board.capabilities, lighting_enabled: false } };
}
