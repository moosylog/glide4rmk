// What a fork's "With … held" card edits, over its picker, as GLIDE's Modifier
// Swap does: which modifiers switch it (wide buttons, either side unless
// "Left or right only"), and whether each held one is used up or passed on.
// Under the picker, "More settings" holds the rest a fork matches.

import { useState } from "react";
import type { Fork } from "../../../model/action-types";
import { groupKept, heldGroups, withGroupKept, withHeldGroup, type ModifierGroup } from "../../../model/fork-draft";
import { StateBitsEditor } from "../../advanced/bits";
import { CloseIcon } from "../../icons";
import { ModGrid } from "../../keymap/ModGrid";
import { MODIFIER_ORDER, modifierLook } from "../../keyface/modifiers";
import { cx, SectionLabel } from "../../kit";
import { useOs } from "../../preferences";
import { useTerms } from "../../terms";
import { sidedWord } from "./fork-words";

const BOX = "flex flex-col gap-2.5 rounded-xl border border-line bg-panel p-4";
const SIDES = ["left", "right"] as const;

function Wide({ on, onClick, children }: { on: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cx(
        "min-w-18 flex-1 cursor-pointer rounded-lg border py-2 text-body font-semibold transition-colors",
        on ? "border-accent bg-accent-dim/40 text-accent" : "border-line-strong text-mute hover:text-ink",
      )}
    >
      {children}
    </button>
  );
}

function Modifiers({ fork, onChange }: { fork: Fork; onChange: (next: Fork) => void }) {
  const term = useTerms();
  const os = useOs();
  const held = heldGroups(fork.match_any);
  const sideOf = (group: ModifierGroup) => held.find((one) => one.group === group)?.side;
  const [oneSided, setOneSided] = useState(() => held.some((one) => one.side !== "both"));
  const set = (group: ModifierGroup, left: boolean, right: boolean) =>
    onChange({ ...fork, match_any: withHeldGroup(fork.match_any, group, left && right ? "both" : left ? "left" : right ? "right" : null) });
  return (
    <div className={BOX}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-body font-semibold text-ink">{term("fork.whichMods")}</span>
        <label className="ml-auto flex cursor-pointer items-center gap-1.5 text-small text-mute">
          <input type="checkbox" checked={oneSided} onChange={(event) => setOneSided(event.target.checked)} /> {term("fork.oneSided")}
        </label>
      </div>
      <div role="group" aria-label={term("fork.whichMods")} data-testid="fork-modifiers" className="flex flex-wrap gap-2">
        {MODIFIER_ORDER.flatMap((group) => {
          const word = modifierLook(group, os).word;
          const side = sideOf(group);
          if (!oneSided)
            return (
              <Wide key={group} on={side === "both"} onClick={() => set(group, side !== "both", side !== "both")}>
                {word}
              </Wide>
            );
          const left = side === "both" || side === "left";
          const right = side === "both" || side === "right";
          return SIDES.map((one) => (
            <Wide key={`${group}-${one}`} on={one === "left" ? left : right} onClick={() => set(group, one === "left" ? !left : left, one === "right" ? !right : right)}>
              {sidedWord(word, one)}
            </Wide>
          ));
        })}
      </div>
      <p className="text-small text-mute">{term(oneSided ? "fork.anyHeldSided" : "fork.anyHeld")}</p>
    </div>
  );
}

/** Used up or passed on, one pill per held modifier: passed on, the computer gets the modifier too. */
function Kept({ fork, becomes, onChange }: { fork: Fork; becomes: string; onChange: (next: Fork) => void }) {
  const term = useTerms();
  const os = useOs();
  const groups = heldGroups(fork.match_any);
  if (groups.length === 0) return null;
  return (
    <div className={BOX}>
      <span className="text-body font-semibold text-ink">{term("fork.keepQuestion")}</span>
      <div role="group" aria-label={term("fork.heldGroup")} className="flex flex-wrap gap-2">
        {groups.map(({ group, side }) => {
          const kept = groupKept(fork, group);
          return (
            <button
              key={group}
              type="button"
              aria-pressed={kept}
              onClick={() => onChange(withGroupKept(fork, group, !kept))}
              className={cx(
                "flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-small font-semibold",
                kept ? "border-ok/40 bg-ok/15 text-ok" : "border-danger/40 bg-danger-dim text-danger",
              )}
            >
              {kept ? <span aria-hidden>✓</span> : <CloseIcon size={12} />}
              {sidedWord(modifierLook(group, os).word, side)}: {term(kept ? "fork.passedOn" : "fork.usedUp")}
            </button>
          );
        })}
      </div>
      <p className="text-small text-mute">{term("fork.keepHint", { becomes, held: modifierLook(groups[0].group, os).word })}</p>
    </div>
  );
}

export function ForkHeld({ fork, becomes, onChange }: { fork: Fork; becomes: string; onChange: (next: Fork) => void }) {
  return (
    <>
      <Modifiers fork={fork} onChange={onChange} />
      <Kept fork={fork} becomes={becomes} onChange={onChange} />
    </>
  );
}

const set = (bits: object) => Object.values(bits).some((group) => Object.values(group as object).some(Boolean));

/** What else a fork matches (LEDs, mouse buttons), what stops it, and every modifier it keeps. */
export function ForkMore({ fork, onChange }: { fork: Fork; onChange: (next: Fork) => void }) {
  const term = useTerms();
  const [open, setOpen] = useState(() => set(fork.match_none) || set({ leds: fork.match_any.leds, mouse: fork.match_any.mouse }));
  return (
    <details open={open} onToggle={(event) => setOpen(event.currentTarget.open)} className="shrink-0 rounded-lg border border-line-soft bg-well px-3 py-2">
      <summary className="cursor-pointer text-body font-medium text-mute">{term("timing.more")}</summary>
      <div className="mt-3 flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <SectionLabel>{term("fork.match")}</SectionLabel>
          <StateBitsEditor value={fork.match_any} onChange={(match_any) => onChange({ ...fork, match_any })} />
        </div>
        <div className="flex flex-col gap-2">
          <SectionLabel>{term("fork.suppress")}</SectionLabel>
          <StateBitsEditor value={fork.match_none} onChange={(match_none) => onChange({ ...fork, match_none })} />
        </div>
        <div className="flex flex-col gap-2">
          <SectionLabel>{term("fork.keep")}</SectionLabel>
          <ModGrid mods={fork.kept_modifiers} onChange={(kept_modifiers) => onChange({ ...fork, kept_modifiers })} />
          <p className="text-small text-mute">{term("fork.keepNote")}</p>
        </div>
      </div>
    </details>
  );
}
