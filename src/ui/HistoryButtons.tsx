// Undo and Redo, as the top bar shows them.

import { RedoIcon, UndoIcon } from "./icons";
import { appShortcut } from "./keyface/modifiers";
import { Button } from "./kit";
import { detectOs } from "./preferences";
import { useWorkbench } from "./state";

const WAIT = "Wait for the keyboard to finish saving";

export function UndoButton() {
  const { history } = useWorkbench();
  return (
    <Button
      variant="ghost"
      className="px-2"
      disabled={!history.canUndo}
      reason={history.phase !== "idle" ? WAIT : "Nothing to undo"}
      onClick={() => void history.undo()}
      aria-label="Undo"
      title={`Undo ${history.undoLabel ?? "the last edit"} · ${appShortcut("Z", detectOs())}`}
    >
      <UndoIcon size={15} />
    </Button>
  );
}

export function RedoButton() {
  const { history } = useWorkbench();
  const host = detectOs();
  return (
    <Button
      variant="ghost"
      className="px-2"
      disabled={!history.canRedo}
      reason={history.phase !== "idle" ? WAIT : "Nothing to redo"}
      onClick={() => void history.redo()}
      aria-label="Redo"
      title={`Redo ${history.redoLabel ?? "the last edit"} · ${appShortcut("Z", host, { shift: true })}${host === "mac" ? "" : ` or ${appShortcut("Y", host)}`}`}
    >
      <RedoIcon size={15} />
    </Button>
  );
}
