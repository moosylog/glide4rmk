// Over the board under Lights: at most one line, what the board cannot show.

import { effectKind } from "../../model/lighting/effect-kinds";
import { PROGRAM_EFFECT } from "../../model/lighting/program-format";
import type { LightsShown } from "../../workbench/lights-shown";
import { useLightView } from "./lightView";
import { useWorkbench } from "../shared/state";
import { useTerms, type TermId } from "../shared/terms";
import { useEffectEngine } from "./useEffectEngine";

/** The one line of help: the first thing that explains a board looking unlike expected. */
function useNote(shown: LightsShown): TermId | null {
  const { bundle } = useWorkbench();
  // Pressing a key to see an effect answer belongs to All, where effects are
  // picked: on a key's tab a click chooses the key.
  const all = useLightView().tab === "all";
  const { engine, failed } = useEffectEngine();
  const effects = shown.effects;
  if (shown.brightness === 0) return "lights.note.off";
  if (!effects || effects.value === 0) return null;
  if (failed) return "lights.note.failed";
  const running = [effects.effect, effects.overlay].flatMap((each) => (each === null ? [] : [bundle.extensionEffectNames[each] ?? ""]));
  if (running.includes(PROGRAM_EFFECT) && effects.program.length === 0) return "lights.note.customEmpty";
  if (engine && engine.effects.join() !== bundle.extensionEffectNames.join()) return "lights.note.approximate";
  const typing = running.some((name) => effectKind(name) === "typing");
  return typing && all ? "lights.note.screenTyping" : "lights.note.screen";
}

export function LightsBar({ shown }: { shown: LightsShown }) {
  const term = useTerms();
  const note = useNote(shown);
  return (
    <div className="flex flex-col items-center gap-1.5" data-lights-bar>
      {note && (
        <p className="text-center text-small text-mute" data-lights-note>
          {term(note)}
        </p>
      )}
    </div>
  );
}
