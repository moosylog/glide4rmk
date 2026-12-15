// The touchpad's words that depend on its settings: a mode's name and its
// short summary ("Scrolls · slow"), and GLIDE's speed names. Words from the
// table come through useTerms; the speed names are plain words other screens
// use too, the same in both voices, so they are kept here (docs/STYLE-GUIDE.md, Words).

import type { PointingMode } from "../../model/action-types";
import type { PointingModeKind } from "../../model/pointing";
import { POINTING_NORMAL_SPEED } from "../../model/pointing-speed";
import { pointingRowKind, pointingSummary, pointingTap } from "../../model/pointing-settings";
import { useWorkbench } from "../state";
import { useTerms, type TermId } from "../terms";

/** GLIDE's seven speeds, slowest first (model/pointing-speed.ts). */
export const SPEED_WORDS = ["Very slow", "Slow", "A bit slower", "Normal", "A bit faster", "Fast", "Very fast"] as const;

export function usePadWords() {
  const term = useTerms();
  /** A mode's name in the window's row: RMK's, in both voices. */
  const modeName = (kind: PointingModeKind): string => kind;
  /** What a mode does, in a few words, as GLIDE's: "Moves the pointer · slow · tap = right click". */
  const summary = (mode: PointingMode): string => {
    const { step } = pointingSummary(mode);
    const parts = [term(`pad.summary.${pointingRowKind(mode)}` as TermId)];
    if (step !== null && step !== POINTING_NORMAL_SPEED) parts.push(SPEED_WORDS[step].toLowerCase());
    const tap = pointingTap(mode);
    if (tap.kind === "button" && tap.button !== null && tap.button !== "left") parts.push(term("pad.tapIs", { button: term(`pad.button.${tap.button}`).toLowerCase() }));
    return parts.join(" · ");
  };
  /** The word inside the pad on the canvas, under its icon. */
  const word = (kind: PointingModeKind): string => (kind === "Scroll" || kind === "Drag" ? kind : term(`pad.word.${kind}` as TermId));
  return { term, modeName, summary, word };
}

/** A pad's name, as the board's profile places it, else its device number. */
export function usePadLabel(): (deviceId: number) => string {
  const { bundle } = useWorkbench();
  return (deviceId) => bundle.model.pointingDevices.find((device) => device.id === deviceId)?.label ?? `Device ${deviceId}`;
}
