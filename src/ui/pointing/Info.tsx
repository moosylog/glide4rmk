// An (i) for a sentence that need not always be on screen: a real button, so a
// tap and the keyboard reach it, that shows and hides the note; hovering it
// shows the sentence too. The note stays in the page, hidden, for the button
// to name it.

import { useId, useState } from "react";
import { InfoIcon } from "../shared/icons";
import { cx } from "../shared/cx";

export function useInfo(label: string, text: string) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return {
    button: (
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={id}
        title={text}
        onClick={() => setOpen(!open)}
        className={cx("flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md hover:bg-hover hover:text-ink", open ? "text-accent" : "text-mute")}
      >
        <InfoIcon size={16} />
      </button>
    ),
    note: (
      <p id={id} hidden={!open} data-popover className="rounded-lg border border-line-soft bg-well px-3 py-2 text-small leading-relaxed text-mute">
        {text}
      </p>
    ),
  };
}
