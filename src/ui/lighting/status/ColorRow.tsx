// One state of a light: its name and colour dot, which opens the colours; a
// colour that is not the light's own can be put back.

import { useState } from "react";
import type { LightingRgb8 } from "../../../model/lighting-types";
import { cssRgb, rgbToHex } from "../../../model/lighting/color";
import { isDark } from "../../../model/lighting/status-cards";
import type { KeyLights } from "../../keymap/useKeyLights";
import { Button } from "../../kit";
import { useTerms } from "../../terms";
import { ColorChoice } from "../ColorChoice";

export function ColorRow({ label, color, initial, lights, open: always, onPick, onReset }: {
  label: string;
  color: LightingRgb8;
  /** The colour a new light has here. */
  initial: LightingRgb8;
  lights: KeyLights;
  /** The colours always show, with no dot to open them. */
  open?: boolean;
  onPick: (color: LightingRgb8 | null) => void;
  onReset: () => void;
}) {
  const term = useTerms();
  const [opened, setOpened] = useState(false);
  const dark = isDark(color);
  const reset = rgbToHex(color) !== rgbToHex(initial) && (
    <Button variant="ghost" className="px-1.5 py-0 text-small" aria-label={term("status.resetOf", { state: label })} onClick={onReset}>
      Reset
    </Button>
  );
  return (
    <div className="flex flex-col gap-1.5" data-color-row={label}>
      {always ? (
        <div className="flex items-center justify-between gap-2 text-body text-mute">
          <span>{label}</span>
          {reset}
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-expanded={opened}
            onClick={() => setOpened(!opened)}
            className="flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-2 rounded-lg border border-line-soft px-2.5 py-1.5 text-body text-ink hover:border-line-strong"
          >
            <span className="min-w-0 truncate">{label}</span>
            <span className="size-4.5 shrink-0 rounded-full border border-line-strong" style={{ background: dark ? "transparent" : cssRgb(color) }} />
          </button>
          {reset}
        </div>
      )}
      {(always || opened) && (
        <ColorChoice value={dark ? null : color} onPick={onPick} darkTitle={term("keyLight.off")} used={lights.yours} usage={lights.usage} onRecolor={lights.recolor} />
      )}
    </div>
  );
}
