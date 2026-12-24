// What kind each of the firmware's effects is, by its name: one that moves on
// its own, or one that answers typing and is dark until a key is pressed. The
// effect picker groups its cards by this and warns when a second effect can
// hide the first. Pure.

export type EffectKind = "moving" | "typing" | "other";

const MOVING = new Set(["Gradient", "Flow", "Vortex", "Sparkle", "Ripple", "Rain"]);
const TYPING = new Set(["Reactive", "Crosshair", "Tracer", "Keyfall", "Shockwave", "Comet"]);

export const effectKind = (name: string): EffectKind => (MOVING.has(name) ? "moving" : TYPING.has(name) ? "typing" : "other");

/** The effects in the picker's groups, each with the firmware's number; empty groups left out. */
export function groupedEffects(names: readonly string[]): Array<{ kind: EffectKind; effects: Array<{ name: string; index: number }> }> {
  const all = names.map((name, index) => ({ name, index }));
  return (["moving", "typing", "other"] as const)
    .map((kind) => ({ kind, effects: all.filter(({ name }) => effectKind(name) === kind) }))
    .filter(({ effects }) => effects.length > 0);
}

/** Whether `second`, on top, can hide most of the effect under it: an effect
 *  that moves on its own lights most keys. Rain's drops leave the rest clear. */
export const canHideBelow = (second: string) => effectKind(second) === "moving" && second !== "Rain";

/** Whether a firmware's effect setting picks a color, by its advertised name ("Rain hue"). */
export const isHueSetting = (param: { name: string }): boolean => /\bhue$/i.test(param.name);
