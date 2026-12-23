// What stops a fork (a key that becomes another while something is held) from
// being applied in its editor (ADR 0020). Pure.

import { emptyFork } from "./slots";
import type { Fork, KeyAction, StateBits } from "./wire";

export function anyStateBits(bits: StateBits): boolean {
  return Object.values(bits.modifiers).some(Boolean) || Object.values(bits.leds).some(Boolean) || Object.values(bits.mouse).some(Boolean);
}

export function forkProblem(fork: Fork): string | null {
  if (fork.trigger === "No") return "Pick the key it changes";
  if (fork.positive_output === "No") return "Pick what it becomes";
  if (!anyStateBits(fork.match_any)) return "Pick what makes it change";
  return null;
}

export type ModifierGroup = "ctrl" | "alt" | "shift" | "gui";

/** The groups in GLIDE's Modifier Swap order: its buttons, pills and words. */
export const HELD_GROUPS: readonly ModifierGroup[] = ["shift", "ctrl", "alt", "gui"];

/** The modifier groups a fork's "with … held" names, as GLIDE's mod-morph
 *  does: a group is either side ("Shift"), or one side when only one is set. */
export function heldGroups(bits: StateBits): Array<{ group: ModifierGroup; side: "both" | "left" | "right" }> {
  return HELD_GROUPS.flatMap((group) => {
    const left = bits.modifiers[`left_${group}`];
    const right = bits.modifiers[`right_${group}`];
    if (!left && !right) return [];
    return [{ group, side: left && right ? ("both" as const) : left ? ("left" as const) : ("right" as const) }];
  });
}

export type HeldSide = "both" | "left" | "right";

/** Which side a group is held on: either side, the left or the right; null takes the group out. */
export function withHeldGroup(bits: StateBits, group: ModifierGroup, side: HeldSide | null): StateBits {
  const left = side === "both" || side === "left";
  const right = side === "both" || side === "right";
  return { ...bits, modifiers: { ...bits.modifiers, [`left_${group}`]: left, [`right_${group}`]: right } };
}

/** Whether the modifier a group holds is passed on with the output (kept) rather than used up. */
export function groupKept(fork: Fork, group: ModifierGroup): boolean {
  return Boolean(fork.kept_modifiers[`left_${group}`] || fork.kept_modifiers[`right_${group}`]);
}

/** The fork with a held group passed on or used up, on the sides it is held on. */
export function withGroupKept(fork: Fork, group: ModifierGroup, kept: boolean): Fork {
  const side = heldGroups(fork.match_any).find((one) => one.group === group)?.side;
  const left = kept && (side === "both" || side === "left");
  const right = kept && (side === "both" || side === "right");
  return { ...fork, kept_modifiers: { ...fork.kept_modifiers, [`left_${group}`]: left, [`right_${group}`]: right } };
}

/** What the editor starts a new fork from: Shift, either side, switches it. */
export function newFork(): Fork {
  const fork = emptyFork();
  return { ...fork, match_any: withHeldGroup(fork.match_any, "shift", "both") };
}

/** The fork on another key. "Normally" goes on sending the key it changes, unless it was set to something else. */
export function withTrigger(fork: Fork, trigger: KeyAction): Fork {
  const follows = fork.negative_output === "No" || JSON.stringify(fork.negative_output) === JSON.stringify(fork.trigger);
  return { ...fork, trigger, negative_output: follows ? trigger : fork.negative_output };
}

/** How many keys send the fork's trigger, which is where the fork applies; none before a key is picked. */
export function keysUsingFork(layers: readonly (readonly KeyAction[])[], fork: Fork): number {
  if (fork.trigger === "No") return 0;
  const trigger = JSON.stringify(fork.trigger);
  return layers.reduce((total, layer) => total + layer.filter((binding) => JSON.stringify(binding) === trigger).length, 0);
}

/** What it sends with the modifiers held and what it sends otherwise swap, as GLIDE's mod-morph cards do. */
export function withOutputsSwapped(fork: Fork): Fork {
  return { ...fork, positive_output: fork.negative_output, negative_output: fork.positive_output };
}
