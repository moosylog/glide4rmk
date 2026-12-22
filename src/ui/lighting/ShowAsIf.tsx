// "Show as if:" on the Status tab: pretend a lock is on or a battery is low, so
// a status light can be seen on the board. Only the picture changes.

import type { PreviewCondition } from "../../model/lighting/preview-conditions";
import { lightView, useLightView } from "../keymap/lightView";
import { Button } from "../kit";
import { useTerms, type TermId } from "../terms";

const LABELS: Record<PreviewCondition, TermId> = {
  batteryLow: "lights.preview.batteryLow",
  charging: "lights.preview.charging",
  usb: "lights.preview.usb",
  bluetooth: "lights.preview.bluetooth",
  caps_lock: "lights.preview.capsLock",
  num_lock: "lights.preview.numLock",
  scroll_lock: "lights.preview.scrollLock",
};

export function ShowAsIf({ conditions }: { conditions: readonly PreviewCondition[] }) {
  const term = useTerms();
  const { preview } = useLightView();
  if (conditions.length === 0) return null;
  return (
    <div role="group" aria-label={term("lights.preview")} className="flex flex-wrap items-center gap-1.5">
      <span className="text-small text-mute">{term("lights.preview")}:</span>
      {conditions.map((condition) => (
        <Button
          key={condition}
          variant={preview.has(condition) ? "primary" : "outline"}
          aria-pressed={preview.has(condition)}
          className="px-2.5 py-1 text-small"
          onClick={() => lightView.togglePreview(condition)}
        >
          {term(LABELS[condition])}
        </Button>
      ))}
    </div>
  );
}
