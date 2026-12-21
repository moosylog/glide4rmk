// The fork editor in the editor shell (ADR 0020), as GLIDE's mod-morph
// builder: one sentence, "When you press [key] with [Shift] held, it sends
// [this], otherwise [that]" (ForkSentence), with each key a key face that opens
// the picker below it, and the modifiers as chips. The cards are the same three
// keys and More conditions (LEDs, mouse buttons, what stops it, what it keeps).

import { useState } from "react";
import type { Fork, KeyAction } from "../../../model/action-types";
import { emptyFork } from "../../../model/slots";
import { labelAt } from "../../../model/behavior-labels";
import { same } from "../../../model/deep-equal";
import { forkProblem, groupKept, heldGroups, keysUsingFork, withGroupKept, withOutputsSwapped } from "../../../model/fork-draft";
import { useWorkbench } from "../../state";
import { termFor, useTerms, useWording } from "../../terms";
import { useKeyText } from "../../useKeyText";
import { SectionLabel } from "../../kit";
import { BehaviorPicker } from "./BehaviorPicker";
import type { Pick } from "../../keymap/pickKey";
import { ModGrid } from "../../keymap/ModGrid";
import { StateBitsEditor } from "../../advanced/bits";
import { modifierLook } from "../../keyface/modifiers";
import { useOs } from "../../preferences";
import { cx } from "../../kit";
import { LIBRARY_KINDS } from "../library";
import type { BehaviorFocus } from "../focus";
import { EditorShell, type EditorCard } from "./EditorShell";
import { ActionCap } from "./ActionCap";
import { FORK_PARTS, ForkSentence } from "./ForkSentence";
import { ForkSummary } from "./ForkSummary";
import { heldWords } from "./fork-words";
import { useApply } from "./useApply";

/** What the picker shows for a fork's key or output: one action, Same as layer
 *  below or a tap pattern; null for a binding it has no tile for (a tap-hold). */
function pickOf(binding: KeyAction): Pick | null {
  if (binding === "No" || binding === "Transparent") return binding;
  if (typeof binding !== "object") return null;
  if ("Single" in binding) return binding.Single;
  if ("Morse" in binding) return { Morse: binding.Morse };
  return null;
}

/** A pick as a fork's key or output: Same as layer below and a tap pattern are whole keys, anything else one action. */
function bindingOf(pick: Pick): KeyAction {
  if (pick === "Transparent" || pick === "No") return pick;
  if (typeof pick === "object" && "Morse" in pick) return { Morse: pick.Morse };
  return { Single: pick };
}

export function ForkEditor({ focus, onClose }: { focus: BehaviorFocus; onClose: () => void }) {
  const { state } = useWorkbench();
  const wording = useWording();
  const term = useTerms();
  const keyText = useKeyText();
  const slot = focus === "new" ? null : focus;
  const original: Fork = slot === null ? emptyFork() : (state.want.forks[slot] ?? emptyFork());
  const ownName = slot === null ? "" : (labelAt(state.notes.labels, "forks", slot)?.name ?? "");
  const [draft, setDraft] = useState<Fork>(() => structuredClone(original));
  const [name, setName] = useState(ownName);
  const ownDescription = slot === null ? "" : (labelAt(state.notes.labels, "forks", slot)?.description ?? "");
  const [description, setDescription] = useState(ownDescription);
  const os = useOs();
  const [selected, setSelected] = useState<string>("trigger");
  const apply = useApply("forks", slot);
  const one = termFor(LIBRARY_KINDS.forks.one, wording);
  const held = heldWords(draft, os).join(" or ");

  const cards: EditorCard[] = [
    ...FORK_PARTS.map(({ id, term: label }) => ({
      id,
      // What it sends with the modifiers and otherwise swap, as GLIDE's mod-morph cases.
      swap: id !== "trigger",
      title: (
        <span className="flex items-center gap-2.5">
          <ActionCap binding={draft[id]} size="lg" />
          <span className="flex min-w-0 flex-col">
            <span>{id === "positive_output" && held ? term("fork.withHeldCard", { held }) : term(label)}</span>
            <span className="truncate text-small font-normal text-mute">{keyText.glyph(draft[id]).text || term("action.none")}</span>
          </span>
        </span>
      ),
    })),
    { id: "more", title: term("fork.more") },
  ];
  const part = FORK_PARTS.find((entry) => entry.id === selected)?.id ?? null;
  const edit = setDraft;
  /** What a key or output sends, in plain words: one action as the keys say it, a whole binding described. */
  const plain = (binding: KeyAction) => (typeof binding === "object" && "Single" in binding ? keyText.label(binding.Single) : keyText.describe(binding));

  return (
    <EditorShell
      subtitle={slot === null ? `New ${one.toLowerCase()}` : `${one} ${slot}`}
      name={name}
      onName={setName}
      namePlaceholder={slot === null ? one : `${one} ${slot}`}
      cards={cards}
      selected={selected}
      onSelect={setSelected}
      dirty={slot === null || name.trim() !== ownName || description !== ownDescription || !same(draft, original)}
      problem={forkProblem(draft)}
      onApply={() => apply(draft, name, { description })}
      onClose={onClose}
      onSwap={() => edit(withOutputsSwapped(draft))}
    >
      <ForkSummary fork={draft} uses={keysUsingFork(state.want.layers, draft)} description={description} onDescription={setDescription} />
      <ForkSentence fork={draft} selected={part} onSelect={setSelected} onChange={edit} />
      <PassedOn fork={draft} onChange={edit} />
      <p className="text-small leading-relaxed text-mute">{term("fork.intro")}</p>
      {part ? (
        <>
          {pickOf(draft[part]) === null && (
            <p className="text-small text-mute">{term("fork.wholeBinding", { binding: keyText.describe(draft[part]) })}</p>
          )}
          <BehaviorPicker
            value={pickOf(draft[part])}
            text={plain(draft[part]) || term("action.none")}
            follow={part}
            wholeKey
            onPick={(pick) => edit({ ...draft, [part]: bindingOf(pick) })}
          />
        </>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <SectionLabel>{term("fork.match")}</SectionLabel>
            <StateBitsEditor value={draft.match_any} onChange={(match_any) => edit({ ...draft, match_any })} />
          </div>
          <div className="flex flex-col gap-2">
            <SectionLabel>{term("fork.suppress")}</SectionLabel>
            <StateBitsEditor value={draft.match_none} onChange={(match_none) => edit({ ...draft, match_none })} />
          </div>
          <div className="flex flex-col gap-2">
            <SectionLabel>{term("fork.keep")}</SectionLabel>
            <ModGrid mods={draft.kept_modifiers} onChange={(kept_modifiers) => edit({ ...draft, kept_modifiers })} />
            <p className="text-small text-mute">{term("fork.keepNote")}</p>
          </div>
        </div>
      )}
    </EditorShell>
  );
}

/** Used up or passed on, one chip per held modifier: passed on, the computer gets the modifier too, like Shift+A. */
function PassedOn({ fork, onChange }: { fork: Fork; onChange: (next: Fork) => void }) {
  const term = useTerms();
  const os = useOs();
  const groups = heldGroups(fork.match_any);
  if (groups.length === 0) return null;
  return (
    <div role="group" aria-label={term("fork.heldGroup")} className="flex flex-wrap items-center gap-1.5">
      {groups.map(({ group }) => {
        const kept = groupKept(fork, group);
        return (
          <button
            key={group}
            type="button"
            aria-pressed={kept}
            onClick={() => onChange(withGroupKept(fork, group, !kept))}
            className={cx(
              "h-7 cursor-pointer rounded-full border px-3 text-small font-semibold transition-colors",
              kept ? "border-accent bg-accent-dim/40 text-accent" : "border-line-strong text-mute hover:text-ink",
            )}
          >
            {modifierLook(group, os).word} · {term(kept ? "fork.passedOn" : "fork.usedUp")}
          </button>
        );
      })}
    </div>
  );
}
