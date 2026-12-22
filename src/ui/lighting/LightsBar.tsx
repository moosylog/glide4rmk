// Over the board under Lights: "With your changes | On the keyboard now" while
// the two differ, and at most one line: that this is only a picture, or what
// the board cannot show.

import type { PreviewCondition } from "../../model/lighting/preview-conditions";
import { effectKind } from "../../model/lighting/effect-kinds";
import { PROGRAM_EFFECT } from "../../model/lighting/program-format";
import type { LightsShown } from "../../workbench/lights-shown";
import { lightView, useLightView } from "../keymap/lightView";
import { Segmented } from "../kit";
import { useWorkbench } from "../state";
import { useTerms, type TermId } from "../terms";
import { useEffectEngine } from "./useEffectEngine";
import { usePreviewConditions } from "./usePreviewConditions";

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
  return typing && all ? "lights.note.screenTyping" : "lights.note.screen";
}

export function LightsBar({ shown, differs }: { shown: LightsShown; differs: boolean }) {
  const { bundle } = useWorkbench();
  const term = useTerms();
  const view = useLightView();
  const { used } = usePreviewConditions();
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
      {note && (
        <p className="text-center text-small text-mute" data-lights-note>
          {term(note)}
        </p>
      )}
    </div>
  );
}
