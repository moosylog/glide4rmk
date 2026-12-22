// Over the board under Lights: "With your changes | On the keyboard now" while
// the two differ, "Show as if:" to pretend a lock is on or a battery is low,
// and at most one line: that this is only a picture, or what the board cannot show.

import { conditionsOffered, conditionsUsed, type PreviewCondition } from "../../model/lighting/preview-conditions";
import { effectKind } from "../../model/lighting/effect-kinds";
import { PROGRAM_EFFECT } from "../../model/lighting/program-format";
import type { LightsShown } from "../../workbench/lights-shown";
import { lightView, useLightView } from "../keymap/lightView";
import { Button, Segmented } from "../kit";
import { useWorkbench } from "../state";
import { useTerms, type TermId } from "../terms";
import { useCapabilities } from "../use-capabilities";
import { useEffectEngine } from "./useEffectEngine";

const LABELS: Record<PreviewCondition, TermId> = {
  batteryLow: "lights.preview.batteryLow",
  charging: "lights.preview.charging",
  usb: "lights.preview.usb",
  bluetooth: "lights.preview.bluetooth",
  caps_lock: "lights.preview.capsLock",
  num_lock: "lights.preview.numLock",
  scroll_lock: "lights.preview.scrollLock",
};

/** The one line of help: the first thing that explains a board looking unlike expected. */
function useNote(shown: LightsShown, used: readonly PreviewCondition[]): TermId | null {
  const { bundle } = useWorkbench();
  const { preview } = useLightView();
  // Pressing a key to see an effect answer belongs to All, where effects are
  // picked: on a key's tab a click chooses the key.
  const all = useLightView().tab === "all";
  const { engine, failed } = useEffectEngine();
  const effects = shown.effects;
  if (shown.brightness === 0) return "lights.note.off";
  if (preview.size > 0) return [...preview].every((each) => used.includes(each)) ? "lights.note.pretend" : "lights.note.pretendUnused";
  if (!effects || effects.value === 0) return null;
  if (failed) return "lights.note.failed";
  const running = [effects.effect, effects.overlay].flatMap((each) => (each === null ? [] : [bundle.extensionEffectNames[each] ?? ""]));
  if (running.includes(PROGRAM_EFFECT) && effects.program.length === 0) return "lights.note.customEmpty";
  if (engine && engine.effects.join() !== bundle.extensionEffectNames.join()) return "lights.note.approximate";
  const typing = running.some((name) => effectKind(name) === "typing");
  if (bundle.session.kind === "offline") return typing && all ? "lights.note.fileTyping" : "lights.note.file";
  return typing && all ? "lights.note.typing" : null;
}

export function LightsBar({ shown, differs }: { shown: LightsShown; differs: boolean }) {
  const { bundle, state } = useWorkbench();
  const term = useTerms();
  const view = useLightView();
  const used = conditionsUsed(state.want.runtimeConditionalScenes, state.reports.lighting.conditionalScenes);
  const capabilities = useCapabilities();
  const conditions = conditionsOffered(used, capabilities.has("lighting.rules"));
  const note = useNote(shown, used);
  const offline = bundle.session.kind === "offline";
  return (
    <div className="flex flex-col items-center gap-1.5" data-lights-bar>
      {differs && !offline && (
        <Segmented
          size="sm"
          layout="fit"
          items={[
            { value: "want", label: term("lights.withChanges") },
            { value: "base", label: term("lights.onKeyboard") },
          ]}
          value={view.onKeyboard ? "base" : "want"}
          onChange={(value) => lightView.setOnKeyboard(value === "base")}
        />
      )}
      {conditions.length > 0 && (
        <div role="group" aria-label={term("lights.preview")} className="flex flex-wrap items-center justify-center gap-1.5">
          <span className="text-small text-mute">{term("lights.preview")}:</span>
          {conditions.map((condition) => (
            <Button
              key={condition}
              variant={view.preview.has(condition) ? "primary" : "outline"}
              aria-pressed={view.preview.has(condition)}
              className="px-2.5 py-1 text-small"
              onClick={() => lightView.togglePreview(condition)}
            >
              {term(LABELS[condition])}
            </Button>
          ))}
        </div>
      )}
      {note && (
        <p className="text-center text-small text-mute" data-lights-note>
          {term(note)}
        </p>
      )}
    </div>
  );
}
