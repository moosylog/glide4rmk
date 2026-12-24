// What the Guard window can fix by itself, the names two things share, and what
// makes a note the same note when it is looked at again. Pure.

import { keyActionReferences, newDuplicates, refKey, type Ref } from "../domain";
import { labelAt } from "../model/behavior-labels";
import { sameValue } from "../model/deep-equal";
import { guardInputOf, slotsOf, type Fix } from "../operations";
import type { KeyAction } from "../model/action-types";
import type { LayoutCheckInput, LayoutFinding } from "./layout-check-types";

/** A binding that is nothing but the reference: emptying it loses nothing. */
const onlyRefers = (action: KeyAction): boolean =>
  typeof action !== "string" && ("Single" in action || "Tap" in action || "Morse" in action) && keyActionReferences(action).length === 1;

/** The fix of a broken reference held by a key or a knob direction. */
export function brokenFix(input: LayoutCheckInput, owner: Ref, missing: Ref): Fix | undefined {
  const { image } = input;
  if (owner.kind === "cell") {
    const action = image.layers[owner.layer]?.[owner.offset];
    return action !== undefined && onlyRefers(action) ? { fix: "clear-key", layer: owner.layer, offset: owner.offset } : undefined;
  }
  if (owner.kind !== "encoder") return undefined;
  const knob = image.encoders[owner.layer]?.[owner.index];
  const broken = (["clockwise", "counter_clockwise"] as const).filter((direction) => {
    const action = knob?.[direction];
    return action !== undefined && onlyRefers(action) && keyActionReferences(action).some((ref) => refKey(ref.to) === refKey(missing));
  });
  return broken.length === 1 ? { fix: "clear-knob", layer: owner.layer, id: owner.index, direction: broken[0] } : undefined;
}

/** The fix of two combos that are the very same: the unnamed one goes. */
export function twinFix(input: LayoutCheckInput, combo: number, twin: number): Fix | undefined {
  const { combos } = input.image;
  if (!sameValue(combos[combo], combos[twin])) return undefined;
  const named = (slot: number) => Boolean(input.labels && labelAt(input.labels, "combos", slot)?.name);
  if (!named(combo)) return { fix: "drop-combo", slot: combo };
  return named(twin) ? undefined : { fix: "drop-combo", slot: twin };
}

const KINDS = { layer: "layer", macro: "macros", morse: "morse", fork: "forks", profile: "profiles", combo: "combos" } as const;

/** Guard's duplicate-name rule, for a layout that already has two of a name. */
export function duplicateNameFindings(input: LayoutCheckInput): LayoutFinding[] {
  let names = guardInputOf(input.image, input.cols, input.labels).names ?? [];
  const findings: LayoutFinding[] = [];
  // One at a time: of three under one name, two need a number.
  for (;;) {
    // Back to front: the later thing is the one that gets the number.
    const [next] = newDuplicates([], [...names].reverse());
    if (!next || next.ref.kind === "cell" || next.ref.kind === "encoder") return findings;
    const kind = KINDS[next.ref.kind];
    const slot = next.ref.index;
    findings.push({
      id: `duplicate-name:${refKey(next.ref)}`,
      rule: "duplicate-name",
      category: "broken",
      severity: "warning",
      target: kind === "layer" ? { kind: "layer", layer: slot } : kind === "combos" ? { kind: "combo", index: slot } : { kind: "behavior", behavior: kind, slot },
      title: `Two are called ${next.name}`,
      explanation: "Nobody can tell them apart by name.",
      meta: { rule: "duplicate-name", name: next.name, kind, slot },
      fix: { fix: "number-name", kind, slot },
    });
    names = names.filter((named) => named !== next);
  }
}

/** A note as it is now: the same text while what it is about is unchanged. */
export function findingSignature(finding: LayoutFinding, input: Pick<LayoutCheckInput, "image" | "cols">): string {
  const { image } = input;
  const target = finding.target;
  const value = !target
    ? null
    : target.kind === "key"
      ? image.layers[target.layer]?.[target.row * input.cols + target.col]
      : target.kind === "encoder"
        ? image.encoders[target.layer]?.[target.id]
        : target.kind === "layer"
          ? [image.metadata[target.layer], image.layers[target.layer]]
          : target.kind === "combo"
            ? image.combos[target.index]
            : slotsOf(image, target.behavior)?.[target.slot];
  const text = JSON.stringify([finding.meta, value ?? null]);
  let hash = 5381;
  for (let i = 0; i < text.length; i += 1) hash = ((hash * 33) ^ text.charCodeAt(i)) >>> 0;
  return `${finding.id}:${hash.toString(36)}`;
}
