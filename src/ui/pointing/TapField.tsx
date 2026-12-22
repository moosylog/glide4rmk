// "When you tap the pad", for every mode, as GLIDE has it beside both Move and
// Scroll: what a tap does in this mode (model/pointing-settings.ts,
// `pointingTap`). Cursor's button is chosen on the mouse; Scroll's and
// Sniper's is the pad's own click, shown, with why it cannot be changed;
// Keypad's tap presses a key; Drag's grabs, with the button held while
// dragging; in Press touching holds the button; Caret's does nothing.

import { useState } from "react";
import type { PointingMode } from "../../model/action-types";
import { pointingButton, pointingTap, withPointingButton, withPointingKey, withPointingTapButton } from "../../model/pointing-settings";
import { PickKeycode } from "../keymap/PickKey";
import { SectionLabel, cx } from "../kit";
import { useKeyText } from "../useKeyText";
import { ButtonPicker } from "./ButtonPicker";
import { usePadWords } from "./padWords";

export function TapField({ mode, tapButtons, onChange }: { mode: PointingMode; tapButtons: boolean; onChange: (mode: PointingMode) => void }) {
  const { term } = usePadWords();
  const keyText = useKeyText();
  const [picking, setPicking] = useState(false);
  const tap = pointingTap(mode);
  const held = pointingButton(mode);
  let body;
  if (tap.kind === "button") {
    const fixed = !tap.choosable ? term("pad.tap.fixed") : !tapButtons ? term("pad.tap.noRemap") : null;
    body = <ButtonPicker value={tap.button} allowsNone={tap.choosable} fixed={fixed} onPick={(button) => onChange(withPointingTapButton(mode, button))} />;
  } else if (tap.kind === "key") {
    body = (
      <div className="flex flex-col gap-2">
        <p className="text-small text-mute">{term("pad.tap.key")}</p>
        <button
          type="button"
          data-testid="pad-key-keycode_tap"
          aria-expanded={picking}
          onClick={() => setPicking(!picking)}
          className={cx(
            "flex h-14 w-28 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg border bg-raised px-1 shadow-sm hover:border-line-strong",
            picking ? "border-accent" : "border-line",
          )}
        >
          <span className="max-w-full truncate font-mono text-ui font-semibold text-ink">{tap.code === "No" ? term("pad.key.nothing") : keyText.label({ Key: { Hid: tap.code } })}</span>
          <span className="text-caption text-faint">{term("pad.key.keycode_tap")}</span>
        </button>
        {picking && (
          <div className="rounded-lg border border-line-soft bg-well p-2 [&_.overflow-x-auto]:shrink-0">
            <PickKeycode
              onPick={(code) => {
                onChange(withPointingKey(mode, "keycode_tap", code));
                setPicking(false);
              }}
            />
          </div>
        )}
      </div>
    );
  } else {
    body = (
      <div className="flex flex-col gap-3">
        <p data-testid="pad-tap-says" className="text-small text-mute">
          {term(`pad.tap.${tap.kind}`)}
        </p>
        {held && (
          <>
            <SectionLabel>{term(tap.kind === "drag" ? "pad.button.Drag" : "pad.button.Press")}</SectionLabel>
            <ButtonPicker value={held.button} allowsNone={false} onPick={(button) => onChange(withPointingButton(mode, button))} />
          </>
        )}
      </div>
    );
  }
  return (
    <div className="flex min-w-0 flex-col gap-2" data-testid="pad-tap">
      <SectionLabel>{term("pad.tap")}</SectionLabel>
      {body}
    </div>
  );
}
