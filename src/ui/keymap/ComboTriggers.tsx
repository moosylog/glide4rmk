// The actions that trigger a combo matching by action, and the way to add one
// that sits on no key (picked from the key picker, like the removed Combos
// tab), plus the link to the chord window in Layout properties.

import type { KeyAction } from "../../model/action-types";
import { KeyPreview } from "../canvas/KeyPreview";
import { keyFace } from "../keyface/keyFace";
import { useFaceContext } from "../keyface/useFaceContext";
import { openProperties } from "../properties/store";
import { useWorkbench } from "../state";
import { useTerms } from "../terms";
import { useKeyText } from "../useKeyText";
import type { ComboFocus } from "./useComboFocus";

const BUTTON = "cursor-pointer rounded-full border border-line px-3 py-1 text-small font-semibold text-ink hover:bg-well";

export function ComboTriggers({ focus, picking, onPicking }: { focus: ComboFocus; picking: boolean; onPicking: (on: boolean) => void }) {
  const term = useTerms();
  const keyText = useKeyText();
  const { state } = useWorkbench();
  const faceContext = useFaceContext();
  const { actions } = focus;

  return (
    <div className="flex flex-col gap-2" data-testid="combo-triggers">
      {actions !== null && (
        <>
          <div className="flex items-center justify-between gap-3 text-body text-mute">
            {term("combo.triggers")}
            <button type="button" data-testid="combo-add-trigger" className={BUTTON} onClick={() => onPicking(!picking)}>
              {picking ? "Done" : term("combo.addTrigger")}
            </button>
          </div>
          {actions.map((action: KeyAction, at) => (
            <div key={at} className="flex items-center gap-2 text-body text-ink" data-testid="combo-trigger">
              <span className="shrink-0"><KeyPreview glyph={keyFace(action, state.want.morse, faceContext)} /></span>
              <span className="mr-auto truncate">{keyText.describe(action)}</span>
              <button type="button" className={BUTTON} aria-label={`${term("combo.removeTrigger")}: ${keyText.describe(action)}`} onClick={() => focus.toggleAction(action)}>
                {term("combo.removeTrigger")}
              </button>
            </div>
          ))}
        </>
      )}
      <p className="text-small text-mute">
        {term("combo.windowHint")}{" "}
        <button type="button" data-testid="combo-window-link" className="cursor-pointer font-semibold text-accent underline" onClick={() => openProperties("options")}>
          {term("combo.window")}
        </button>
      </p>
    </div>
  );
}
