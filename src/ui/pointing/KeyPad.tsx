// The keys Caret and Keypad press, drawn where the motion goes: keycaps above,
// below, left and right of the pad. Clicking a keycap opens the key picker
// under them for that key. Keypad's tap key is with the tap (TapField.tsx).

import { useState } from "react";
import type { HidKeyCode, PointingMode } from "../../model/action-types";
import { pointingKeys, withPointingKey, type PointingKeyField } from "../../model/pointing-settings";
import { PickKeycode } from "../keymap/PickKey";
import { SectionLabel, cx } from "../kit";
import type { TermId } from "../terms";
import { useKeyText } from "../useKeyText";
import { PadIcon } from "./PadIcon";
import { usePadWords } from "./padWords";

const PLACE: Record<PointingKeyField, string> = {
  keycode_up: "col-start-2 row-start-1",
  keycode_left: "col-start-1 row-start-2",
  keycode_tap: "col-start-2 row-start-2",
  keycode_right: "col-start-3 row-start-2",
  keycode_down: "col-start-2 row-start-3",
};

export function KeyPad({ mode, onChange }: { mode: PointingMode; onChange: (mode: PointingMode) => void }) {
  const { term } = usePadWords();
  const keyText = useKeyText();
  const [open, setOpen] = useState<PointingKeyField | null>(null);
  // The tap's key is "When you tap the pad" (TapField.tsx); here the four directions around the pad.
  const keys = pointingKeys(mode).filter((key) => key.field !== "keycode_tap");
  if (keys.length === 0) return null;
  const cap = (field: PointingKeyField, code: HidKeyCode) => (
    <button
      key={field}
      type="button"
      data-testid={`pad-key-${field}`}
      aria-expanded={open === field}
      onClick={() => setOpen(open === field ? null : field)}
      className={cx(
        PLACE[field],
        "flex h-14 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg border bg-raised px-1 shadow-sm transition-colors duration-120 hover:border-line-strong",
        open === field ? "border-accent" : "border-line",
      )}
    >
      <span className="max-w-full truncate font-mono text-ui font-semibold text-ink">{code === "No" ? term("pad.key.nothing") : keyText.label({ Key: { Hid: code } })}</span>
      <span className="max-w-full truncate text-caption text-faint">{term(`pad.key.${field}` as TermId)}</span>
    </button>
  );

  return (
    <div className="flex flex-col gap-2" data-testid="pad-keys">
      <SectionLabel>{term("pad.keys")}</SectionLabel>
      <div className="grid w-full max-w-xs grid-cols-3 grid-rows-3 gap-1.5">
        {keys.map(({ field, code }) => cap(field, code))}
        <div className="col-start-2 row-start-2 flex h-14 items-center justify-center rounded-lg border border-dashed border-line-soft text-faint">
          <PadIcon className="size-6" />
        </div>
      </div>
      {open && (
        <div className="rounded-lg border border-line-soft bg-well p-2 [&_.overflow-x-auto]:shrink-0">
          <div className="mb-1.5 text-small font-semibold text-mute">{term(`pad.key.${open}` as TermId)}</div>
          <PickKeycode
            onPick={(code) => {
              onChange(withPointingKey(mode, open, code));
              setOpen(null);
            }}
          />
        </div>
      )}
    </div>
  );
}
