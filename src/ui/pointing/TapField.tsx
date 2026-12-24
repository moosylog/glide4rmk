// "When you tap the pad", for every mode, as GLIDE has it beside both Move and
// Scroll: what a tap does in this mode (model/pointing-settings.ts,
// `pointingTap`), under a picture of a tapping finger. Cursor's button is
// chosen on mouse tiles; Scroll's and Sniper's is the pad's own click, shown
// locked; Keypad's tap presses a key; Drag and Press choose the button held
// (their picture, ModeEditor.tsx, shows the gesture); Caret's does nothing.

import { useState } from "react";
import type { PointingMode } from "../../model/action-types";
import { pointingButton, pointingTap, withPointingButton, withPointingKey, withPointingTapButton } from "../../model/pointing-settings";
import { PickKeycode } from "../keymap/PickKey";
import { SectionLabel } from "../shared/kit";
import { cx } from "../shared/cx";
import { useKeyText } from "../shared/useKeyText";
import { ButtonPicker, type Fixed } from "./ButtonPicker";
import { intoView } from "./intoView";
import { usePadWords } from "./padWords";

/** A fingertip touching: what "tap" looks like. */
function TapIcon() {
  return (
    <svg className="size-6 shrink-0 text-accent" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="3" fill="currentColor" />
      <circle cx="12" cy="12" r="7" />
      <path d="M12 1.5v1M12 21.5v1M1.5 12h1M21.5 12h1" />
    </svg>
  );
}

export function TapField({ mode, tapButtons, onChange }: { mode: PointingMode; tapButtons: boolean; onChange: (mode: PointingMode) => void }) {
  const { term } = usePadWords();
  const keyText = useKeyText();
  const [picking, setPicking] = useState(false);
  const tap = pointingTap(mode);
  const held = pointingButton(mode);
  const holds = tap.kind === "drag" || tap.kind === "press";
  const title = tap.kind === "drag" ? term("pad.button.Drag") : tap.kind === "press" ? term("pad.button.Press") : term("pad.tap");
  let body;
  if (tap.kind === "button") {
    // Firmware without CursorRemap locks every mode, Cursor included: say that first.
    const fixed: Fixed | null = !tapButtons
      ? { says: term("pad.tap.noRemapShort"), why: term("pad.tap.noRemap") }
      : !tap.choosable
        ? { says: term("pad.tap.fixedShort"), why: term("pad.tap.fixed") }
        : null;
    body = <ButtonPicker value={tap.button} allowsNone={tap.choosable} fixed={fixed} label={title} onPick={(button) => onChange(withPointingTapButton(mode, button))} />;
  } else if (tap.kind === "key") {
    const name = tap.code === "No" ? term("pad.key.nothing") : keyText.label({ Key: { Hid: tap.code } });
    body = (
      <div className="flex flex-col gap-2">
        <button
          type="button"
          data-testid="pad-key-keycode_tap"
          aria-expanded={picking}
          aria-label={term("pad.key.named", { key: term("pad.key.keycode_tap"), code: name })}
          title={term("pad.key.keycode_tap")}
          onClick={() => setPicking(!picking)}
          className={cx(
            "flex h-14 w-28 cursor-pointer items-center justify-center gap-2 rounded-lg border bg-raised px-1 shadow-sm hover:border-line-strong",
            picking ? "border-accent" : "border-line",
          )}
        >
          <span className="min-w-0 truncate font-mono text-ui font-semibold text-ink">{name}</span>
          <svg className="size-3.5 shrink-0 text-mute" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 20l1-5L16 4l4 4L9 19zM14 6l4 4" />
          </svg>
        </button>
        {picking && (
          <div ref={intoView} className="rounded-lg border border-line-soft bg-well p-2 [&_.overflow-x-auto]:shrink-0">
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
  } else if (holds) {
    body = held && <ButtonPicker value={held.button} allowsNone={false} label={title} onPick={(button) => onChange(withPointingButton(mode, button))} />;
  } else {
    body = (
      <p data-testid="pad-tap-says" className="text-small text-mute">
        {term("pad.tap.nothing")}
      </p>
    );
  }
  return (
    <div
      className="flex min-w-0 flex-col gap-2"
      data-testid="pad-tap"
      onKeyDown={(event) => {
        // Escape puts the key picker away first, not the window.
        if (event.key !== "Escape" || !picking) return;
        event.stopPropagation();
        setPicking(false);
      }}
    >
      <div className="flex items-center gap-2">
        {!holds && <TapIcon />}
        <SectionLabel>{title}</SectionLabel>
      </div>
      {body}
    </div>
  );
}
