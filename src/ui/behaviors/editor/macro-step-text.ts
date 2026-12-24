// A macro step in words: how a key can be sent, each kind's colour and a step in short.

import { type MacroStep, type SendKind } from "../../../model/macros";
import { useKeyText } from "../../shared/useKeyText";
import { useTerms, type TermId } from "../../shared/terms";

export const SEND_KINDS: ReadonlyArray<{ value: SendKind; label: string; hint: string }> = [
  { value: "tap", label: "Tap and release", hint: "Presses the key and lets it go before the next step." },
  { value: "press", label: "Hold down", hint: "Presses the key and keeps it held down." },
  { value: "release", label: "Release", hint: "Lets go of a key an earlier step held down." },
];

const KIND_WORD: Record<"release" | "text" | "delay" | "letGo", string> & Record<"tap" | "press", TermId> = {
  tap: "word.tap",
  press: "word.hold",
  release: "Release",
  text: "Type",
  delay: "Pause",
  letGo: "On release",
};

/** The colour of a step's kind word, as GLIDE colours its mode headings. */
export function kindTone(kind: MacroStep["kind"]): string {
  if (kind === "tap" || kind === "press") return "text-warn";
  if (kind === "release" || kind === "letGo") return "text-macro-release";
  return "text-mute";
}

/** A step in short: its kind word and what it sends. */
export function useStepText(): (step: MacroStep) => { kind: string; body: string } {
  const keyText = useKeyText();
  const term = useTerms();
  return (step) => {
    const kind = step.kind === "tap" || step.kind === "press" ? term(KIND_WORD[step.kind]) : KIND_WORD[step.kind];
    switch (step.kind) {
      case "text":
        return { kind, body: step.text ? `“${step.text}”` : term("action.none") };
      case "delay":
        return { kind, body: `${step.ms} ms` };
      case "letGo":
        return { kind, body: "The steps below run when you let go" };
      default:
        return { kind, body: keyText.label(step.action) || "nothing" };
    }
  };
}
