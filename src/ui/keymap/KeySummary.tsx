// What a key does, in one read-only line: the Appearance tab's stand-in for the
// slot rows, since that tab changes how a key looks, not what it does.

import type { Action, KeyAction } from "../../model/action-types";
import { labelAt } from "../../model/behavior-labels";
import type { Slot, KeySlots } from "../../model/key-slots";
import { LIBRARY_KINDS } from "../behaviors/library";
import { useWorkbench } from "../shared/state";
import { termFor, useTerms, useWording } from "../shared/terms";
import { useKeyText } from "../shared/useKeyText";

export function KeySummary({ action, slots }: { action: KeyAction; slots: KeySlots }) {
  const { state } = useWorkbench();
  const term = useTerms();
  const wording = useWording();
  const keyText = useKeyText();
  const does = (value: Action) => (value === "No" ? term("keys.doesNothing") : keyText.describeAction(value));
  const part = (slot: Slot, value: Action) => `${term(`slot.${slot}`)}: ${does(value)}`;

  let text: string;
  if (slots.kind === "slots") {
    const { tap, hold, doubleTap } = slots;
    text =
      tap === "No" && hold === null && doubleTap === null
        ? term("keys.doesNothing")
        : [part("tap", tap), hold === null ? "" : part("hold", hold), doubleTap === null ? "" : part("doubleTap", doubleTap)].filter(Boolean).join("; ");
  } else if (slots.kind === "transparent") {
    text = term("keys.sameAsBelow");
  } else if (slots.kind === "morse") {
    const kind = termFor(LIBRARY_KINDS.morse.one, wording);
    text = `${kind}: ${labelAt(state.notes.labels, "morse", slots.index)?.name || `${kind} ${slots.index}`}`;
  } else if (typeof action === "object" && "Unknown" in action) {
    text = term("keys.unknown");
  } else {
    text = `${term("behavior.layerModTap")}: ${keyText.describe(action)}`;
  }

  return (
    <p data-testid="key-summary" className="text-body leading-relaxed text-ink">
      {text}
    </p>
  );
}
