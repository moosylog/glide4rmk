// The right side of the touchpad window: what the pad does on the row chosen
// in the rail, as GLIDE's row of choices (CursorRemap under "More"), a line
// saying what that mode does, and only that mode's settings below it. A mode
// change keeps what the two modes share (model/pointing-settings.ts).

import { useState } from "react";
import type { PointingMode } from "../../model/action-types";
import { pointingModeKind, type PointingModeKind } from "../../model/pointing";
import { hiddenPointingSettings, switchPointingKind } from "../../model/pointing-settings";
import { ChevronRightIcon } from "../icons";
import { SectionLabel, cx } from "../kit";
import type { TermId } from "../terms";
import { ButtonPicker } from "./ButtonPicker";
import { KeyPad } from "./KeyPad";
import { DirectionField, DirectionsField } from "./ModeFields";
import { ModeIcon } from "./ModeIcon";
import { SpeedField } from "./SpeedField";
import { usePadWords } from "./padWords";

export interface OfferedModes {
  row: PointingModeKind[];
  more: PointingModeKind[];
}

/** GLIDE's choice: a row of buttons in a well, the chosen one filled with the accent; each with its mode's icon. */
function ModeChoice({ kinds, value, onPick }: { kinds: PointingModeKind[]; value: PointingModeKind | null; onPick: (kind: PointingModeKind) => void }) {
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
  const inMore = offered.more.includes(kind);
  const [showMore, setShowMore] = useState<boolean | null>(null);
  const moreOpen = showMore ?? inMore;
  const hidden = hiddenPointingSettings(mode);
  const pick = (next: PointingModeKind) => onChange(switchPointingKind(mode, next));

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
        <ModeChoice kinds={offered.row} value={inMore ? null : kind} onPick={pick} />
        {offered.more.length > 0 && (
          <>
            <button
              type="button"
              data-testid="pad-more"
              aria-expanded={moreOpen}
              onClick={() => setShowMore(!moreOpen)}
              className="flex cursor-pointer items-center gap-1.5 self-start text-small font-semibold text-mute hover:text-ink"
            >
              <ChevronRightIcon size={10} className={cx("transition-transform duration-120", moreOpen && "rotate-90")} />
              {term("pad.more")}
            </button>
            {moreOpen && <ModeChoice kinds={offered.more} value={inMore ? kind : null} onPick={pick} />}
          </>
        )}
        <p data-testid="pad-explain" className="text-small leading-relaxed text-mute">
          {term(`pad.explain.${kind}` as TermId)}
        </p>
      </div>

      <div className="grid gap-x-8 gap-y-5 md:grid-cols-2">
        <div className="flex flex-col gap-5">
          <SpeedField key={kind} mode={mode} onChange={onChange} />
          <DirectionField mode={mode} onChange={onChange} />
        </div>
        <div className="flex flex-col gap-5">
          <DirectionsField mode={mode} onChange={onChange} />
          <KeyPad key={kind} mode={mode} onChange={onChange} />
          <ButtonPicker mode={mode} onChange={onChange} />
        </div>
      </div>

      {hidden > 0 && (
        <p data-testid="pad-hidden" className="text-small italic text-faint">
          {hidden === 1 ? term("pad.hiddenOne") : term("pad.hiddenMany", { count: String(hidden) })}
        </p>
      )}
    </div>
  );
}
