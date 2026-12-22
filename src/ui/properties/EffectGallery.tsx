// The firmware's effects as a gallery of cards for one slot (the effect, or
// the second effect on top): wrapping grids of buttons under "Moves on its
// own", "Answers typing" and "Other" (model/lighting/effect-kinds.ts), the one
// filling the slot pressed. Names and numbers are the firmware's own. A
// firmware without Custom shows its card greyed, saying so. Each card plays its
// effect (EffectPreview.tsx).

import { useId } from "react";
import { Button, cx } from "../kit";
import { PROGRAM_EFFECT } from "../../model/lighting/program-format";
import { groupedEffects } from "../../model/lighting/effect-kinds";
import { useTerms } from "../terms";
import { EffectPreview, type CardPlay } from "./EffectPreview";

function EffectCard({ name, number, chosen, onPick, note, disabled, play }: {
  play?: CardPlay;
  name: string;
  /** A short word under the name, such as that the effect is experimental. */
  note?: string;
  /** The firmware's number for the effect; none on the card that empties the slot. */
  number?: number;
  chosen: boolean;
  onPick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={chosen}
      disabled={disabled}
      title={number === undefined ? undefined : `Effect ${number} · ${name}`}
      onClick={onPick}
      className={cx(
        "flex min-w-0 cursor-pointer flex-col gap-1 rounded-lg border px-2.5 py-1.5 text-left transition-colors disabled:cursor-not-allowed",
        disabled && "opacity-50",
        chosen ? "border-accent bg-accent-dim text-ink" : "border-line-strong text-mute enabled:hover:border-mute enabled:hover:text-ink",
      )}
    >
      <span className="flex w-full min-w-0 items-center gap-2">
        <span className={cx("flex size-3 shrink-0 items-center justify-center rounded-full border", chosen ? "border-accent" : "border-mute")}>
          {chosen && <span className="size-1.5 rounded-full bg-accent" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-body font-semibold">{name}</span>
          {note && <span className="block truncate text-caption text-warn">{note}</span>}
        </span>
        {number !== undefined && <span className="tnum shrink-0 text-caption text-faint">#{number}</span>}
      </span>
      {number !== undefined && <EffectPreview name={name} play={play} />}
    </button>
  );
}

const GRID = "grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-1.5";

export function EffectGallery({ label, names, value, onPick, empty, missingCustom, play }: {
  /** The palette and speed picked, and whether the effects are on. */
  play?: CardPlay;
  label: string;
  names: string[];
  /** The effect filling the slot; undefined while the slot is empty. */
  value: number | undefined;
  onPick: (effect: number) => void;
  /** For a slot that may stay empty: the card that empties it. */
  empty?: { name: string; onPick: () => void };
  /** On firmware without Custom: its greyed card, with the way to RGB Studio. */
  missingCustom?: { onStudio: () => void };
}) {
  const heading = useId();
  const term = useTerms();
  if (names.length === 0) return null;
  const groups = groupedEffects(names);
  if (missingCustom && !groups.some((group) => group.kind === "other")) groups.push({ kind: "other", effects: [] });
  return (
    <div role="group" aria-labelledby={heading} className="flex flex-col gap-1.5">
      <span id={heading} className="text-body text-mute">
        {label}
      </span>
      {empty && (
        <div className={GRID}>
          <EffectCard name={empty.name} chosen={value === undefined} onPick={empty.onPick} />
        </div>
      )}
      {groups.map(({ kind, effects }) => (
        <div key={kind} className="flex flex-col gap-1" data-effect-kind={kind}>
          <span className="text-caption text-faint">{term(`rgb.kind.${kind}`)}</span>
          <div className={GRID}>
            {effects.map(({ name, index }) => (
              <EffectCard
                key={index}
                name={name}
                play={play}
                note={name === PROGRAM_EFFECT ? term("studio.experimental") : undefined}
                number={index}
                chosen={value === index}
                onPick={() => onPick(index)}
              />
            ))}
            {kind === "other" && missingCustom && <EffectCard name={PROGRAM_EFFECT} chosen={false} disabled onPick={() => {}} />}
          </div>
          {kind === "other" && missingCustom && (
            <div className="flex flex-wrap items-center gap-2 text-small text-mute">
              <span>{term("rgb.customMissing")}</span>
              <Button variant="ghost" className="px-1.5 py-0 text-small" onClick={missingCustom.onStudio}>
                {term("rgb.openRgbStudio")}
              </Button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
