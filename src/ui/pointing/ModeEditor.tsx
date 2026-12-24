// The right side of the touchpad window: what the pad does on the row chosen
// in the rail, as GLIDE's row of choices, a picture of what that mode does,
// and below it the same sections for every mode, as GLIDE has them for Move
// and Scroll: speed and direction, and when you tap the pad. CursorRemap is
// Cursor with its tap's button chosen. A mode change keeps what the two modes
// share (model/pointing-settings.ts).

import type { PointingMode } from "../../model/action-types";
import { pointingModeKind, type PointingModeKind } from "../../model/pointing";
import { hiddenPointingSettings, pointingButton, pointingFlips, pointingKeys, pointingRowKind, switchPointingKind } from "../../model/pointing-settings";
import { cx } from "../shared/cx";
import type { TermId } from "../shared/terms";
import { useKeyText } from "../shared/useKeyText";
import { useInfo } from "./Info";
import { KeyPad } from "./KeyPad";
import { DirectionField, DirectionsField } from "./ModeFields";
import { ModeIcon } from "../shared/canvas/ModeIcon";
import { PadDemo } from "./PadDemo";
import { SpeedField } from "./SpeedField";
import { TapField } from "./TapField";
import { usePadWords } from "./padWords";

export interface OfferedModes {
  row: PointingModeKind[];
  /** Whether a tap's button can be chosen (Cursor's, through CursorRemap). */
  tapButtons: boolean;
}

/** GLIDE's choice: the modes in a well, the chosen one filled with the accent; each its icon over the word the pad on the keyboard says. */
function ModeChoice({ kinds, value, label, onPick }: { kinds: PointingModeKind[]; value: PointingModeKind; label: string; onPick: (kind: PointingModeKind) => void }) {
  const { word, term } = usePadWords();
  return (
    <div role="group" aria-label={label} className="grid shrink-0 grid-cols-4 gap-1 rounded-xl border border-line bg-raised p-1 sm:grid-cols-7">
      {kinds.map((kind) => (
        <button
          key={kind}
          type="button"
          data-testid={`pad-mode-${kind}`}
          aria-pressed={kind === value}
          title={term(`pad.explain.${kind}` as TermId)}
          onClick={() => onPick(kind)}
          className={cx(
            "flex min-h-14 min-w-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg px-1 py-1.5 text-center text-small font-semibold transition-colors duration-120",
            kind === value ? "bg-accent-fill text-on-accent shadow-sm" : "text-mute hover:bg-hover hover:text-ink",
          )}
        >
          <ModeIcon kind={kind} className="size-6 shrink-0" />
          {word(kind)}
        </button>
      ))}
    </div>
  );
}

function ResetIcon() {
  return (
    <svg className="size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 12a8 8 0 1 0 2.5-5.800M6 2v5h5" />
    </svg>
  );
}

/** The mode as a moving picture, its steps where it has them, and its sentence on the (i). */
function ModePicture({ mode, onReset }: { mode: PointingMode; onReset: () => void }) {
  const { term } = usePadWords();
  const keyText = useKeyText();
  const kind = pointingRowKind(mode);
  const says = term(`pad.explain.${kind}` as TermId);
  const info = useInfo(term("pad.about"), says);
  const codes = Object.fromEntries(pointingKeys(mode).map(({ field, code }) => [field, code === "No" ? "" : keyText.label({ Key: { Hid: code } })]));
  const keys = kind === "Keypad" ? { up: codes.keycode_up, down: codes.keycode_down, left: codes.keycode_left, right: codes.keycode_right } : undefined;
  const steps = kind === "Drag" ? (["grab", "drag", "drop"] as const) : kind === "Press" ? (["hold", "drag", "release"] as const) : null;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-3">
        <PadDemo kind={kind} flips={pointingFlips(mode)} keys={keys} button={pointingButton(mode)?.button} label={says} className="h-24 w-auto max-w-full shrink" />
        {steps && (
          <ol className="flex flex-col gap-1 text-small font-semibold text-ink" data-testid="pad-steps">
            {steps.map((step, index) => (
              <li key={index} className="flex items-center gap-1.5">
                <span aria-hidden="true" className="flex size-4 items-center justify-center rounded-full border border-line-strong text-caption text-mute">
                  {index + 1}
                </span>
                {term(`pad.step.${step}`)}
              </li>
            ))}
          </ol>
        )}
        {/* The modes without steps say it in one short line, the pad's own words; the picture's name has the sentence. */}
        {!steps && (
          <span aria-hidden="true" data-testid="pad-line" className="text-small font-semibold text-ink">
            {term(kind === "Sniper" ? "pad.fineAim" : (`pad.summary.${kind}` as TermId))}
          </span>
        )}
        <span className="ml-auto flex items-center gap-1">
          <button
            type="button"
            data-testid="pad-reset"
            title={term("pad.resetTitle")}
            onClick={onReset}
            className="flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-2 text-small font-semibold text-mute hover:bg-hover hover:text-ink"
          >
            <ResetIcon />
            {term("pad.reset")}
          </button>
          {info.button}
        </span>
      </div>
      {info.note}
      <p data-testid="pad-explain" className="sr-only">
        {says}
      </p>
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
        <ModeChoice kinds={offered.row} value={row} label={term("pad.does")} onPick={pick} />
        <ModePicture key={row} mode={mode} onReset={onReset} />
      </div>

      {/* Caret's and Keypad's keys are what they are for: first, the directions beside them. */}
      {pointingKeys(mode).length > 0 && (
        <div className="flex flex-wrap items-start gap-x-8 gap-y-3">
          <KeyPad key={`keys-${kind}`} mode={mode} onChange={onChange} />
          <DirectionsField mode={mode} onChange={onChange} />
        </div>
      )}

      {/* The same sections for every mode, as GLIDE's Move and Scroll: motion on the left, the tap on the right. */}
      <div className="grid grid-cols-1 items-start gap-x-8 gap-y-5 md:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-5">
          <SpeedField key={kind} mode={mode} onChange={onChange} />
          <DirectionField mode={mode} onChange={onChange} />
        </div>
        <TapField key={`tap-${row}`} mode={mode} tapButtons={offered.tapButtons} onChange={onChange} />
      </div>

      {hidden > 0 && (
        <p data-testid="pad-hidden" className="flex items-center gap-1.5 text-small text-mute">
          <svg className="size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 11h14v9H5zM8 11V8a4 4 0 0 1 8 0v3" />
          </svg>
          {hidden === 1 ? term("pad.hiddenOne") : term("pad.hiddenMany", { count: String(hidden) })}
        </p>
      )}
    </div>
  );
}
