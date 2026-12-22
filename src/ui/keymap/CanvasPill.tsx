// The pill at the top of the keymap canvas, as in GLIDE: what is happening
// (a move under way, a paste refused) or, on a touch screen until dismissed,
// how to use the canvas (canvasHint.ts).
// With something on the clipboard the bar takes the hint's place, as in GLIDE; messages still show.

import { CloseIcon } from "../icons";
import { hintDismissed, useCanvasHint } from "./canvasHint";

const TOUCH_HINT = "Tap a key to edit • Long-press for options • Drag to swap";

export function CanvasPill({ message, hint = true }: { message: string | null; hint?: boolean }) {
  const hinting = useCanvasHint() && hint;
  if (!message && !hinting) return null;
  return (
    <div
      aria-live="polite"
      className="flex items-center gap-2 rounded-full border border-line-strong bg-panel/90 py-1.5 pr-2 pl-4 text-small font-medium text-mute shadow-lg backdrop-blur"
    >
      <span className="min-w-0">{message ?? TOUCH_HINT}</span>
      {!message && (
        <button
          type="button"
          aria-label="Hide this hint"
          title="Hide this hint"
          onClick={() => hintDismissed.set(true)}
          className="flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full text-faint hover:bg-hover hover:text-ink"
        >
          <CloseIcon size={10} />
        </button>
      )}
    </div>
  );
}
