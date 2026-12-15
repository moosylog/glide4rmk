// The right side of the touchpad window: what the pad does on the row chosen
// in the rail, as GLIDE's row of choices (CursorRemap under "More"), a line
// saying what that mode does, and only that mode's settings below it. A mode
// change keeps what the two modes share (model/pointing-settings.ts).

import { useState } from "react";
import type { PointingMode } from "../../model/action-types";
import { pointingModeKind, type PointingModeKind } from "../../model/pointing";
import { hiddenPointingSettings, switchPointingKind } from "../../model/pointing-settings";
import { ChevronRightIcon } from "../icons";
import { SectionLabel, Segmented, cx } from "../kit";
import type { TermId } from "../terms";
import { ButtonField, DirectionField, DirectionsField, KeysField } from "./ModeFields";
import { SpeedField } from "./SpeedField";
import { usePadWords } from "./padWords";

export interface OfferedModes {
  row: PointingModeKind[];
  more: PointingModeKind[];
}

export function ModeEditor({ mode, offered, onChange }: { mode: PointingMode; offered: OfferedModes; onChange: (mode: PointingMode) => void }) {
  const { term, modeName } = usePadWords();
  const kind = pointingModeKind(mode);
  const inMore = offered.more.includes(kind);
  const [showMore, setShowMore] = useState<boolean | null>(null);
  const moreOpen = showMore ?? inMore;
  const hidden = hiddenPointingSettings(mode);
  const pick = (next: PointingModeKind) => onChange(switchPointingKind(mode, next));
  const items = (kinds: PointingModeKind[]) => kinds.map((value) => ({ value, label: <span data-testid={`pad-mode-${value}`}>{modeName(value)}</span> }));

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <SectionLabel>{term("pad.does")}</SectionLabel>
        <Segmented layout="fit" size="md" className="flex-wrap" items={items(offered.row)} value={inMore ? null : kind} onChange={pick} />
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
            {moreOpen && <Segmented layout="fit" size="md" items={items(offered.more)} value={inMore ? kind : null} onChange={pick} />}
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
          <KeysField mode={mode} onChange={onChange} />
          <ButtonField mode={mode} onChange={onChange} />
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
