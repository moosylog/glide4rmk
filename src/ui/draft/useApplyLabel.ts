// What an Apply button says: where its change goes, as the message after it
// does (ui/lighting/whereItGoes.ts): "Apply to the keyboard" in Live, "Add to
// the draft" when it waits for Send, "Apply to the layout" in a file.

import type { TermId } from "../shared/terms";
import { useTerms } from "../shared/terms";
import { useWhereItGoes, type WhereItGoes } from "../lighting/whereItGoes";

const LABEL: Record<WhereItGoes, TermId> = {
  "rgb.onKeyboard": "apply.keyboard",
  "rgb.inDraft": "apply.draft",
  "rgb.inFile": "apply.layout",
};

export function useApplyLabel(): string {
  const term = useTerms();
  const where = useWhereItGoes();
  return term(LABEL[where()]);
}
