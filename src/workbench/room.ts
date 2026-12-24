// What Properties → Room counts, read from the workbench: the keyboard's limits
// from its capabilities, what you want (unsent changes included), and the
// behaviors nothing uses (the reference graph's answer). Pure.

import type { CapabilityId, CapabilitySet, TableCapabilityId } from "../capabilities";
import { roomRows, type RoomLimits, type RoomRow } from "../model/room";
import { behaviorRowsInputOf, unusedBehaviorRows } from "./behavior-rows";
import type { WorkbenchState } from "./state";
import { holdTriggerPositionsOf, macroOpsOf, morseProfilesOf } from "./wanted";

export function roomLimits(capabilities: CapabilitySet, layers: number): RoomLimits {
  const table = (id: TableCapabilityId) => capabilities.get(id);
  const has = (id: CapabilityId) => capabilities.has(id);
  const scenes = table("lighting.scenes");
  return {
    keyLights: scenes?.slots,
    differentLights: scenes?.styles ?? undefined,
    macroText: table("behaviors.macros")?.bytes,
    macros: table("behaviors.macros")?.slots,
    combos: table("combos")?.slots,
    morse: table("behaviors.morse")?.slots,
    forks: table("behaviors.forks")?.slots,
    layers,
    holdKeys: has("behaviors.profiles.holdTriggers") ? table("behaviors.profiles.holdTriggers")?.slots : undefined,
    rules: table("lighting.rules")?.slots,
    timings: table("behaviors.profiles")?.slots,
  };
}

export function roomOf(state: WorkbenchState, capabilities: CapabilitySet, board: { layers: number; cols: number }): RoomRow[] {
  const { want } = state;
  const unused: RoomLimits = {};
  const rowOf = { macros: "macros", morse: "morse", forks: "forks", profiles: "timings" } as const;
  for (const { kind } of unusedBehaviorRows(behaviorRowsInputOf(state, board.cols))) unused[rowOf[kind]] = (unused[rowOf[kind]] ?? 0) + 1;
  return roomRows(
    {
      layers: want.layers,
      metadata: want.metadata,
      scenes: want.scenes,
      macroOps: macroOpsOf(state),
      combos: want.combos,
      morse: want.morse,
      forks: want.forks,
      holdKeys: holdTriggerPositionsOf(state).length,
      rules: want.runtimeConditionalScenes.length,
      timings: morseProfilesOf(state).length,
    },
    roomLimits(capabilities, board.layers),
    unused,
  );
}
