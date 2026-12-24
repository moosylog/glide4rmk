// The tap-hold profile editor in the editor shell (ADR 0020), made as GLIDE's
// Tap or Hold settings: its name (kept on the keyboard; left empty, one is
// filled in), description and timing, and under "More settings" the keys that
// can make it a hold, all applied together as one operation. A keyboard whose
// firmware keeps no such keys says so there; the window then fits the timing
// alone (`fit`).

import { useState } from "react";
import type { MatrixPosition, MorseProfile } from "../../../model/action-types";
import { emptyMorseProfile } from "../../../model/slots";
import { profileUses } from "../../../model/key-slots";
import { usedOnKeys } from "./used-on";
import { same } from "../../../model/deep-equal";
import { freeName, labelAt } from "../../../model/behavior-labels";
import { holdTriggerProblem, holdTriggersOf, sameKeys } from "../../../model/hold-triggers";
import { DEFAULT_TAP_HOLD_PROFILE } from "../../../model/morse";
import { profileNameProblem } from "../../../operations";
import { useWorkbench } from "../../shared/state";
import { termFor, useTerms, useWording } from "../../shared/terms";
import { useCapability } from "../../shared/use-capabilities";
import { morseProfileSummary, timingProblem } from "../../shared/morse-profile";
import { LIBRARY_KINDS } from "../library";
import type { BehaviorFocus } from "../focus";
import { EditorShell } from "./EditorShell";
import { HoldTriggerKeys } from "./HoldTriggerKeys";
import { Description } from "./parts";
import { TimingFields } from "./TimingFields";
import { useApply } from "./useApply";
import { morseProfilesOf } from "../../../workbench/wanted";
import { holdTriggerPositionsOf } from "../../../workbench/wanted";

export function ProfileEditor({ focus, onClose }: { focus: BehaviorFocus; onClose: () => void }) {
  const { state } = useWorkbench();
  const wording = useWording();
  const term = useTerms();
  const keysTable = useCapability("behaviors.profiles.holdTriggers");
  const slot = focus === "new" ? null : focus;
  const entry = slot === null ? undefined : morseProfilesOf(state).find((profile) => profile.index === slot);
  const original: MorseProfile = entry?.profile ?? emptyMorseProfile();
  const table = holdTriggerPositionsOf(state);
  const [originalKeys] = useState<MatrixPosition[]>(() => (slot === null ? [] : holdTriggersOf(table, slot)));
  const [draft, setDraft] = useState<MorseProfile>(() => structuredClone(original));
  const [keys, setKeys] = useState<MatrixPosition[]>(originalKeys);
  const [name, setName] = useState(entry?.name ?? "");
  const ownDescription = slot === null ? "" : (labelAt(state.notes.labels, "profiles", slot)?.description ?? "");
  const [description, setDescription] = useState(ownDescription);
  const apply = useApply("profiles", slot);
  const one = termFor(LIBRARY_KINDS.profiles.one, wording);
  const profiles = morseProfilesOf(state);
  const others = profiles.filter((profile) => profile.index !== slot).map((profile) => profile.name);
  // No name typed: a made one keeps its own, a new one is named by its kind and slot.
  let free = 0;
  while (profiles.some((profile) => profile.index === free)) free += 1;
  const fallback = entry?.name || freeName(`${one} ${free}`, others);
  const boardDefault = holdTriggersOf(table, DEFAULT_TAP_HOLD_PROFILE).length;
  const othersKeys = slot === null ? table.length : table.filter((position) => position.profile !== slot).length;
  const keysChanged = !sameKeys(keys, originalKeys);
  const problem =
    timingProblem(draft, term) ?? profileNameProblem(name.trim() || fallback, others) ?? (keysChanged ? holdTriggerProblem(table, slot ?? -1, keys, keysTable?.slots ?? null) : null);
  const uses = slot === null ? 0 : (profileUses(state.want.layers).get(slot) ?? 0);

  return (
    <EditorShell
      kind="profiles"
      subtitle={slot === null ? `New ${one.toLowerCase()}` : `${one} ${slot}`}
      name={name}
      onName={setName}
      namePlaceholder={fallback}
      cards={[{ id: "timing", root: true, label: one, value: morseProfileSummary(draft, term), sub: usedOnKeys(term, uses) }]}
      selected="timing"
      onSelect={() => {}}
      dirty={slot === null || (name.trim() || fallback) !== (entry?.name ?? "") || description !== ownDescription || !same(draft, original) || keysChanged}
      problem={problem}
      onApply={() => apply(draft, name.trim() || fallback, { description, ...(keysTable && keysChanged ? { holdTriggers: keys } : {}) })}
      onClose={onClose}
      fit={!keysTable}
    >
      <Description value={description} onChange={setDescription} placeholder={term("profile.descriptionHint")} />
      <TimingFields value={draft} onChange={setDraft} childrenSet={keys.length > 0}>
        {keysTable ? (
          <HoldTriggerKeys inline profile={slot} keys={keys} onChange={setKeys} boardDefault={boardDefault} others={othersKeys} capacity={keysTable.slots} />
        ) : (
          <div>
            <span className="text-body font-semibold text-ink">{term("holdKeys.title")}</span>
            <p className="text-small text-mute">{term("holdKeys.unsupported")}</p>
          </div>
        )}
      </TimingFields>
    </EditorShell>
  );
}
