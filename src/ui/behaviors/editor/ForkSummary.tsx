// What a fork does in one line, as GLIDE's mod-morph editor opens on it:
// "Normally Esc, with Shift ~", what it is for (its description), and on how
// many keys it is used. The words of the held modifiers are shared with the
// sentence and the "With Shift held" card.

import type { Fork } from "../../../model/action-types";
import { useOs } from "../../preferences";
import { useTerms } from "../../terms";
import { useKeyText } from "../../useKeyText";
import { TextInput } from "../../kit";
import { heldWords } from "./fork-words";

export function ForkSummary({ fork, uses, description, onDescription }: { fork: Fork; uses: number; description: string; onDescription: (text: string) => void }) {
  const term = useTerms();
  const keyText = useKeyText();
  const os = useOs();
  const held = heldWords(fork, os).join(" or ");
  const text = (binding: Fork["trigger"]) => keyText.glyph(binding).text || term("action.none");
  const summary = held ? term("fork.summary", { normal: text(fork.negative_output), held, becomes: text(fork.positive_output) }) : term("fork.summaryNone");
  return (
    <div data-testid="fork-summary" className="flex flex-col gap-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <span className="text-body font-semibold text-ink">{summary}</span>
        <span className="text-small text-mute">{term(uses === 0 ? "fork.usedNone" : uses === 1 ? "fork.usedOne" : "fork.usedMany", { count: uses })}</span>
      </div>
      <TextInput value={description} onChange={(event) => onDescription(event.target.value)} placeholder={term("fork.descriptionHint")} aria-label={term("fork.descriptionHint")} />
    </div>
  );
}
