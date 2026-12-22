// The right side of the touchpad window: what the pad does on the row chosen
// in the rail, as GLIDE's row of choices, a line saying what that mode does,
// and below it the same sections for every mode, as GLIDE has them for Move
// and Scroll: speed and direction, and when you tap the pad. CursorRemap is
// Cursor with its tap's button chosen. A mode change keeps what the two modes
// share (model/pointing-settings.ts).

import type { PointingMode } from "../../model/action-types";
import { pointingModeKind, type PointingModeKind } from "../../model/pointing";
import { hiddenPointingSettings, pointingRowKind, switchPointingKind } from "../../model/pointing-settings";
import { SectionLabel, cx } from "../kit";
import type { TermId } from "../terms";
import { KeyPad } from "./KeyPad";
import { DirectionField, DirectionsField } from "./ModeFields";
import { ModeIcon } from "./ModeIcon";
import { SpeedField } from "./SpeedField";
import { TapField } from "./TapField";
import { usePadWords } from "./padWords";

export interface OfferedModes {
  row: PointingModeKind[];
  /** Whether a tap's button can be chosen (Cursor's, through CursorRemap). */
  tapButtons: boolean;
}

/** GLIDE's choice: a row of buttons in a well, the chosen one filled with the accent; each with its mode's icon. */
function ModeChoice({ kinds, value, onPick }: { kinds: PointingModeKind[]; value: PointingModeKind; onPick: (kind: PointingModeKind) => void }) {
  const { modeName } = usePadWords();
  return (
    <div className="flex w-fit max-w-full flex-wrap gap-1 rounded-xl border border-line bg-raised p-1">
      {kinds.map((kind) => (
        <button
          key={kind}
          type="button"
          data-testid={`pad-mode-${kind}`}
          aria-pressed={kind === value}
          onClick={() => onPick(kind)}
          className={cx(
            "flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-body font-semibold transition-colors duration-120",
            kind === value ? "bg-accent-fill text-on-accent shadow-sm" : "text-mute hover:bg-hover hover:text-ink",
          )}
        >
          <ModeIcon kind={kind} className="size-4 shrink-0" />
          {modeName(kind)}
        </button>
      ))}
    </div>
  );
}

export function ModeEditor({ mode, offered, onChange, onReset }: { mode: PointingMode; offered: OfferedModes; onChange: (mode: PointingMode) => void; onReset: () => void }) {
  const { term } = usePadWords();
  const kind = pointingModeKind(mode);
  const row = pointingRowKind(mode);
  const hidden = hiddenPointingSettings(mode);
  const pick = (next: PointingModeKind) => next !== row && onChange(switchPointingKind(mode, next));

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <SectionLabel>{term("pad.does")}</SectionLabel>
          <button
            type="button"
            data-testid="pad-reset"
            title={term("pad.resetTitle")}
            onClick={onReset}
            className="cursor-pointer text-small font-semibold text-mute underline underline-offset-2 hover:text-ink"
          >
            {term("pad.reset")}
          </button>
        </div>
        <ModeChoice kinds={offered.row} value={row} onPick={pick} />
        <p data-testid="pad-explain" className="text-small leading-relaxed text-mute">
          {term(`pad.explain.${row}` as TermId)}
        </p>
      </div>

      {/* The same sections for every mode, as GLIDE's Move and Scroll: motion on the left, the tap on the right. */}
      <div className="grid grid-cols-1 items-start gap-x-8 gap-y-5 md:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-5">
          <SpeedField key={kind} mode={mode} onChange={onChange} />
          <DirectionField mode={mode} onChange={onChange} />
          <DirectionsField mode={mode} onChange={onChange} />
          <KeyPad key={`keys-${kind}`} mode={mode} onChange={onChange} />
        </div>
        <TapField key={`tap-${row}`} mode={mode} tapButtons={offered.tapButtons} onChange={onChange} />
      </div>

      {hidden > 0 && (
        <p data-testid="pad-hidden" className="text-small italic text-faint">
          {hidden === 1 ? term("pad.hiddenOne") : term("pad.hiddenMany", { count: String(hidden) })}
        </p>
      )}
    </div>
  );
}
