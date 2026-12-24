// GLIDE4RMK Guard as the io's judge (ADR 0011, 0019): every caller of `makeIo`
// gets it unless it passes another judge, for every write (workbench/guard-io.ts).
// A stop refuses the change. An ask
// needs someone to answer; the screen passes `ask` (a question in a window),
// any other caller (a test, later WebMCP) has nobody to ask, so the change is refused.

import { judgeChange, refKey, type GuardFinding, type GuardInput, type GuardLimits } from "../domain";
import { guardInputOf } from "../operations";
import type { KeyboardImage } from "../sync";
import type { BehaviorLabels } from "../model/behavior-labels";
import type { Judge } from "./apply";

export interface GuardVoice {
  /** What a refusal says when the change breaks a reference. */
  stopped?(stops: readonly GuardFinding[], after: KeyboardImage): string;
  /** Whether the person lets a change that cuts layers off go ahead; without one, it does not. */
  ask?(asks: readonly GuardFinding[], after: KeyboardImage): Promise<boolean>;
}

function plainStop(stops: readonly GuardFinding[]): string {
  const missing = stops.filter((finding) => finding.rule === "broken-reference").length;
  const twice = stops.find((finding) => finding.rule === "duplicate-name");
  if (missing === 0 && twice) return `Nothing was changed: two would be called ${twice.name}`;
  if (missing === 0 && stops.some((finding) => finding.rule === "does-not-fit")) return "Nothing was changed: it is more than this keyboard can hold";
  if (missing === 0) return "Nothing was changed: a macro would run itself and never stop";
  return `Nothing was changed: ${missing === 1 ? "a layer or slot it points at does not exist" : `${missing} layers and slots it points at do not exist`}`;
}

const unasked = (asks: readonly GuardFinding[]) =>
  asks.some((finding) => finding.rule === "unreachable-layer") ? "it cuts layers off" : "it removes something still in use";

/** Guard's judge for a board with `cols` columns. A refusal carries its
 *  reason and Guard's findings, so a caller without the screen can act on it. */
export function guardOf(cols: number, voice: GuardVoice = {}, limits?: GuardLimits): Judge {
  const inputOf = (image: KeyboardImage, names?: BehaviorLabels): GuardInput => ({ ...guardInputOf(image, cols, names), limits });
  return async (before, after, { ask = true, removing = [], labels } = {}) => {
    const told = new Set(removing.map(refKey));
    const findings = judgeChange(inputOf(before, labels?.[0]), inputOf(after, labels?.[1])).filter((found) => !(found.rule === "emptied-in-use" && told.has(refKey(found.subject))));
    const stops = findings.filter((finding) => finding.tier === "stop");
    if (stops.length > 0) return { ok: false, message: (voice.stopped ?? plainStop)(stops, after), guarded: true, reason: "stopped", findings: stops };
    const asks = findings.filter((finding) => finding.tier === "ask");
    if (!ask || asks.length === 0) return { ok: true };
    if (voice.ask && (await voice.ask(asks, after))) return { ok: true };
    return {
      ok: false,
      message: voice.ask ? "Rejected, so nothing was changed" : `Nothing was changed: ${unasked(asks)}, and nobody was asked`,
      guarded: true,
      reason: voice.ask ? "rejected" : "unanswered",
      findings: asks,
    };
  };
}
