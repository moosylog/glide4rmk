// Where a lighting change will go, for the Apply button before it: the layout
// file, the draft (until Send) or the keyboard. The lights, brightness,
// background and effects go to the keyboard at once in Draft too while
// Settings' "RGB Apply" is on (ADR 0019); layer lights and rules wait in the
// draft. The message after a change reads where it went from the io's answer
// (`went`, workbench/io-result.ts) through `whereItWent`.

import { useWorkbench } from "../state";
import { PREFERENCES, usePreference } from "../preferences";
import type { ChangeDestination } from "../../workbench";
import { inDraft } from "../../model/link-state";

export type LightingChange = "controls" | "stored";

/** Where a change goes, as the term that says it. */
export type WhereItGoes = "rgb.onKeyboard" | "rgb.inDraft" | "rgb.inFile";

export function useWhereItGoes(): (change: LightingChange) => WhereItGoes {
  const { bundle, state } = useWorkbench();
  const realtime = usePreference(PREFERENCES.realtimeLighting);
  return (change) => {
    if (bundle.session.kind === "offline") return "rgb.inFile";
    if (change === "controls" && realtime) return "rgb.onKeyboard";
    return inDraft(state) ? "rgb.inDraft" : "rgb.onKeyboard";
  };
}

/** Where an accepted change went, as the term that says it. */
export function whereItWent(went: ChangeDestination): WhereItGoes {
  return went === "file" ? "rgb.inFile" : went === "draft" ? "rgb.inDraft" : "rgb.onKeyboard";
}
