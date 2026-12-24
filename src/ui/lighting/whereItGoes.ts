// Where a change will go, for the Apply button before it: the layout file, the
// draft (until Send) or the keyboard (Live). The message after a change reads
// where it went from the io's answer (`went`, workbench/io-result.ts) through
// `whereItWent`.

import { useWorkbench } from "../shared/state";
import type { ChangeDestination } from "../../workbench";
import { inDraft } from "../../model/link-state";

/** Where a change goes, as the term that says it. */
export type WhereItGoes = "rgb.onKeyboard" | "rgb.inDraft" | "rgb.inFile";

export function useWhereItGoes(): () => WhereItGoes {
  const { bundle, state } = useWorkbench();
  return () => {
    if (bundle.session.kind === "offline") return "rgb.inFile";
    return inDraft(state) ? "rgb.inDraft" : "rgb.onKeyboard";
  };
}

/** Where an accepted change went, as the term that says it. */
export function whereItWent(went: ChangeDestination): WhereItGoes {
  return went === "file" ? "rgb.inFile" : went === "draft" ? "rgb.inDraft" : "rgb.onKeyboard";
}
