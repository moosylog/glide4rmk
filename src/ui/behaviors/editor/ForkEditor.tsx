// The fork editor in the editor shell (ADR 0020), made as GLIDE's Modifier
// Swap: the cards are what it does in one line (with its description), the key
// it changes, what that sends normally and what it sends with the modifiers
// held. A fork keeps its own trigger: it changes every key that sends it.

import { useState } from "react";
import type { Fork, KeyAction } from "../../../model/action-types";
import { emptyFork } from "../../../model/slots";
import { labelAt } from "../../../model/behavior-labels";
import { same } from "../../../model/deep-equal";
import { forkProblem, groupKept, heldGroups, keysUsingFork, newFork, withOutputsSwapped, withTrigger } from "../../../model/fork-draft";
import { useWorkbench } from "../../state";
import { termFor, useTerms, useWording } from "../../terms";
import { useKeyText } from "../../useKeyText";
import { SectionLabel, TextInput } from "../../kit";
import { BehaviorPicker } from "./BehaviorPicker";
import type { Pick } from "../../keymap/pickKey";
import { useOs } from "../../preferences";
import { LIBRARY_KINDS } from "../library";
import type { BehaviorFocus } from "../focus";
import { EditorShell, type EditorCard } from "./EditorShell";
import { ForkHeld, ForkMore } from "./ForkHeld";
import { heldWords } from "./fork-words";
import { useApply } from "./useApply";

/** What the picker shows for a fork's key or output: one action, Same as layer
 *  below or a tap pattern; null for a binding it has no tile for (a tap-hold). */
type ForkPart = "trigger" | "negative_output" | "positive_output";
const ROOT = "summary";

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
  const [draft, setDraft] = useState<Fork>(() => (slot === null ? newFork() : structuredClone(original)));
  const [name, setName] = useState(ownName);
  const ownDescription = slot === null ? "" : (labelAt(state.notes.labels, "forks", slot)?.description ?? "");
  const [description, setDescription] = useState(ownDescription);
  const os = useOs();
  // A new one starts on the key it changes, a made one on what it sends with the modifiers held.
  const [selected, setSelected] = useState<string>(slot === null ? "trigger" : "positive_output");
  const apply = useApply("forks", slot);
  const one = termFor(LIBRARY_KINDS.forks.one, wording);
  const groups = heldGroups(draft.match_any);
  const held = heldWords(draft, os).join(" or ");
  const heldOr = held || term("fork.aModifier");
  const glyph = (binding: KeyAction) => keyText.glyph(binding).text || term("action.none");
  const summary = held
    ? term("fork.summary", { normal: glyph(draft.negative_output), held, becomes: glyph(draft.positive_output) })
    : term("fork.summaryNone");
  const uses = keysUsingFork(state.want.layers, draft);
  const passed = groups.some(({ group }) => groupKept(draft, group));

  const cards: EditorCard[] = [
    { id: ROOT, root: true, label: one, value: summary, sub: term(uses === 0 ? "fork.usedNone" : uses === 1 ? "fork.usedOne" : "fork.usedMany", { count: uses }) },
    { id: "trigger", label: term("fork.trigger"), value: glyph(draft.trigger) },
    // What it sends with the modifiers and otherwise swap, as GLIDE's mod-morph cases.
    { id: "negative_output", swap: true, label: term("fork.negative"), value: glyph(draft.negative_output) },
    {
      id: "positive_output",
      swap: true,
      label: term("fork.withHeldCard", { held: heldOr }),
      value: glyph(draft.positive_output),
      sub: held ? `${held} · ${term(passed ? "fork.passedOn" : "fork.usedUp")}` : term("fork.noModifier"),
    },
  ];
  const part = selected === ROOT ? null : (selected as ForkPart);
  const edit = setDraft;
  /** What a key or output sends, in plain words: one action as the keys say it, a whole binding described. */
  const plain = (binding: KeyAction) => (typeof binding === "object" && "Single" in binding ? keyText.label(binding.Single) : keyText.describe(binding));
  const headings: Record<ForkPart, string> = {
    trigger: term("fork.trigger"),
    negative_output: term("fork.sendNormally"),
    positive_output: term("fork.sendHeld", { held: heldOr }),
  };

  return (
    <EditorShell
      kind="forks"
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
      {part === null ? (
        <>
          <SectionLabel>{term("behavior.description")}</SectionLabel>
          <TextInput value={description} onChange={(event) => setDescription(event.target.value)} placeholder={term("fork.descriptionHint")} aria-label={term("behavior.description")} />
        </>
      ) : (
        <>
          {part === "positive_output" && <ForkHeld fork={draft} becomes={glyph(draft.positive_output)} onChange={edit} />}
          <SectionLabel>{headings[part]}</SectionLabel>
          {part === "trigger" && <p className="-mt-2 text-small text-mute">{term("fork.triggerHint")}</p>}
          {pickOf(draft[part]) === null && <p className="text-small text-mute">{term("fork.wholeBinding", { binding: keyText.describe(draft[part]) })}</p>}
          <BehaviorPicker
            value={pickOf(draft[part])}
            text={(draft[part] !== "No" && plain(draft[part])) || term("action.none")}
            follow={part}
            wholeKey
            onPick={(pick) => edit(part === "trigger" ? withTrigger(draft, bindingOf(pick)) : { ...draft, [part]: bindingOf(pick) })}
          />
          {part === "positive_output" && <ForkMore fork={draft} onChange={edit} />}
        </>
      )}
    </EditorShell>
  );
}
