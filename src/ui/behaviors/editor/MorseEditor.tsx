// The tap pattern (morse) editor in the editor shell (ADR 0020), made as
// GLIDE's Multi-Tap: the cards are the pattern in one line, then one per
// pattern of taps and holds with what it sends. The first card's editor holds
// the description and the timing; a pattern's holds its taps and holds and the
// mini picker on what it sends.

import { useState } from "react";
import type { Action, Morse } from "../../../model/action-types";
import { emptyMorse } from "../../../model/slots";
import { morseUses } from "../../../model/key-slots";
import { usedOnKeys } from "./used-on";
import { labelAt } from "../../../model/behavior-labels";
import { same } from "../../../model/deep-equal";
import { MAX_MORSE_ELEMENTS, elementsToPattern, morsePatternGlyph, patternElements, type MorseElement } from "../../../model/morse";
import { morseProblem, withNewPattern, withoutPattern, withPattern, withPatternAction, withPatternActionsSwapped } from "../../../model/morse-draft";
import { useWorkbench } from "../../shared/state";
import { useCapability } from "../../shared/use-capabilities";
import { termFor, useTerms, useWording } from "../../shared/terms";
import { useKeyText } from "../../shared/useKeyText";
import { Button, SectionLabel } from "../../shared/kit";
import { BehaviorPicker } from "./BehaviorPicker";
import { timingProblem } from "../../shared/morse-profile";
import { LIBRARY_KINDS } from "../library";
import type { BehaviorFocus } from "../focus";
import { EditorShell, type EditorCard } from "./EditorShell";
import { TimingFields } from "./TimingFields";
import { useApply } from "./useApply";
import { patternWords } from "./morse-words";
import { Description, FieldBox, Wide } from "./parts";

const ROOT = "timing";

function PatternEditor({
  index,
  elements,
  action,
  onElements,
  onAction,
}: {
  index: number;
  elements: MorseElement[];
  action: Action;
  onElements: (next: MorseElement[]) => void;
  onAction: (next: Action) => void;
}) {
  const term = useTerms();
  const keyText = useKeyText();
  const full = elements.length >= MAX_MORSE_ELEMENTS;
  const fullWhy = full ? `At most ${MAX_MORSE_ELEMENTS}` : undefined;
  return (
    <>
      <FieldBox>
        <div className="flex items-center gap-2">
          <span className="flex-1 text-body font-semibold text-ink">{term("morse.pattern")}</span>
          <span className="font-mono text-title tracking-wide text-accent">{morsePatternGlyph(elementsToPattern(elements))}</span>
        </div>
        <div className="flex gap-2">
          <Wide on={false} disabled={full} title={fullWhy} onClick={() => onElements([...elements, "tap"])}>
            ● {term("word.tap")}
          </Wide>
          <Wide on={false} disabled={full} title={fullWhy} onClick={() => onElements([...elements, "hold"])}>
            ▬ {term("word.hold")}
          </Wide>
          <Button disabled={elements.length <= 1} reason="A pattern needs a tap or a hold" onClick={() => onElements(elements.slice(0, -1))} aria-label="Remove the last">
            ⌫
          </Button>
        </div>
      </FieldBox>
      <SectionLabel>{term("morse.sends", { pattern: patternWords(term, elementsToPattern(elements)) })}</SectionLabel>
      <BehaviorPicker value={action} text={(action !== "No" && keyText.label(action)) || term("action.none")} follow={`pattern${index}`} onPick={(pick) => onAction(pick as Action)} />
    </>
  );
}

export function MorseEditor({ focus, onClose }: { focus: BehaviorFocus; onClose: () => void }) {
  const { state } = useWorkbench();
  const wording = useWording();
  const term = useTerms();
  const keyText = useKeyText();
  const slot = focus === "new" ? null : focus;
  const original: Morse = slot === null ? emptyMorse() : (state.want.morse[slot] ?? emptyMorse());
  const ownName = slot === null ? "" : (labelAt(state.notes.labels, "morse", slot)?.name ?? "");
  const [draft, setDraft] = useState<Morse>(() => (slot === null ? withNewPattern(emptyMorse()) : structuredClone(original)));
  const [name, setName] = useState(ownName);
  const ownDescription = slot === null ? "" : (labelAt(state.notes.labels, "morse", slot)?.description ?? "");
  const [description, setDescription] = useState(ownDescription);
  // Opens on the first pattern, as GLIDE's Multi-Tap does on its first tap.
  const [selected, setSelected] = useState("p0");
  const apply = useApply("morse", slot);
  const one = termFor(LIBRARY_KINDS.morse.one, wording);
  const max = useCapability("behaviors.morse")?.perSlot ?? 0;

  const remove = (index: number) => {
    setDraft(withoutPattern(draft, index));
    setSelected(ROOT);
  };
  const sends = (action: Action) => (action !== "No" && keyText.label(action)) || term("action.none");
  const words = (pattern: number) => patternWords(term, pattern);
  const uses = slot === null ? 0 : (morseUses(state.want.layers).get(slot) ?? 0);
  const cards: EditorCard[] = [
    {
      id: ROOT,
      root: true,
      label: one,
      value: draft.actions.map(([pattern, action]) => `${words(pattern)}: ${sends(action)}`).join(" · ") || term("action.none"),
      sub: usedOnKeys(term, uses),
    },
    ...draft.actions.map(([pattern, action], index) => ({
      id: `p${index}`,
      label: words(pattern),
      value: sends(action),
      onRemove: () => remove(index),
      swap: true,
    })),
  ];
  const index = selected.startsWith("p") ? Number(selected.slice(1)) : -1;
  const entry = draft.actions[index];

  return (
    <EditorShell
      kind="morse"
      subtitle={slot === null ? `New ${one.toLowerCase()}` : `${one} ${slot}`}
      name={name}
      onName={setName}
      namePlaceholder={slot === null ? one : `${one} ${slot}`}
      cards={cards}
      selected={entry ? selected : ROOT}
      onSelect={setSelected}
      add={{
        label: term("morse.add", { max }),
        disabled: draft.actions.length >= max,
        reason: `At most ${max} patterns fit`,
        onClick: () => {
          setDraft(withNewPattern(draft));
          setSelected(`p${draft.actions.length}`);
        },
      }}
      dirty={slot === null || name.trim() !== ownName || description !== ownDescription || !same(draft, original)}
      problem={timingProblem(draft.profile, term) ?? morseProblem(draft, max, words)}
      onApply={() => apply(draft, name, { description })}
      onClose={onClose}
      onSwap={(from, to) => setDraft(withPatternActionsSwapped(draft, Number(from.slice(1)), Number(to.slice(1))))}
    >
      {entry ? (
        <PatternEditor
          key={index}
          index={index}
          elements={patternElements(entry[0])}
          action={entry[1]}
          onElements={(elements) => setDraft(withPattern(draft, index, elements))}
          onAction={(action) => setDraft(withPatternAction(draft, index, action))}
        />
      ) : (
        <>
          <Description value={description} onChange={setDescription} placeholder={term("morse.descriptionHint")} />
          <TimingFields patterns value={draft.profile} onChange={(profile) => setDraft({ ...draft, profile })} />
        </>
      )}
    </EditorShell>
  );
}
