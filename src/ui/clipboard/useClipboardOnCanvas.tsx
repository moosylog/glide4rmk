// The Magic Clipboard's part of the keymap's canvas (ui/shared/canvas/part.ts): the
// bar over the board, the keys a paste would overwrite outlined while its Paste
// is pointed at, Copy and Paste in a key's menu and by Ctrl/⌘ C and V, and a
// refusal in the pill. The steps are useKeyClipboard.ts'.

import { useMemo, useState } from "react";
import { selectedKeys, selectionShowing } from "../../model/key-selection";
import type { KeyView } from "../../model/keyboard";
import type { CanvasPart } from "../shared/canvas/part";
import { appShortcut } from "../shared/keyface/modifiers";
import { detectOs } from "../shared/preferences";
import type { MenuEntry } from "../shared/RowMenu";
import { useWorkbench } from "../shared/state";
import { useTerms } from "../shared/terms";
import { pasteBlocked, pasteLabel } from "./clipBar";
import { ClipboardBar } from "./ClipboardBar";
import { useKeyClipboard } from "./useKeyClipboard";
import { useMagicClipboard } from "./useMagicClipboard";

export function useClipboardOnCanvas(): CanvasPart {
  const { state } = useWorkbench();
  const term = useTerms();
  const { run, held, message, selectionCopied, pasteTargets, style } = useKeyClipboard();
  const magic = useMagicClipboard();
  const { selection, uiLayer } = state.view;
  const [preview, setPreview] = useState(false);
  const targets = useMemo(
    () => new Set(preview ? pasteTargets().map(({ row, col }) => `${row},${col}`) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [preview, held, selection, uiLayer],
  );

  const menu = (key: KeyView): MenuEntry[] => {
    const only = { type: "key" as const, row: key.row, col: key.col };
    // Copy takes the selection when the key is in it, else the key.
    const chosen = selectedKeys(selection);
    const copying = chosen.some((each) => each.row === key.row && each.col === key.col) ? chosen.length : 1;
    const count = held?.count ?? 0;
    return [
      {
        id: "copy",
        label: copying > 1 ? term("clip.copyMany", { count: copying }) : term("clip.copyOne"),
        hint: appShortcut("C", detectOs()),
        run: () => void run("copy", copying > 1 ? selectionShowing(selection, key) : only),
      },
      held && held.kind !== "keys"
        ? { id: "paste", label: pasteLabel(held.kind, held.count, term), disabled: true, reason: pasteBlocked(held, "keys", term) ?? undefined }
        : {
            id: "paste",
            label: count > 1 ? term("clip.pasteMany", { count }) : term("clip.pasteOne"),
            hint: appShortcut("V", detectOs()),
            run: () => void run("paste", only),
          },
      ...(style
        ? [
            {
              id: "pasteStyle",
              label: count > 1 ? term("clip.pasteStyleMany", { count }) : term("clip.pasteStyleOne"),
              disabled: style.blocked !== null,
              reason: style.blocked ?? undefined,
              run: () => void run("pasteStyle", only),
            },
          ]
        : []),
    ];
  };

  return {
    look: (key) => ({ pasteTarget: targets.has(`${key.row},${key.col}`) }),
    menu,
    shortcuts: "Control+C Meta+C Control+V Meta+V",
    message,
    bar: held && (
      <ClipboardBar
        held={held}
        selected={selectedKeys(selection).length}
        copied={selectionCopied}
        onCopy={() => run("copy", selection)}
        onPaste={() => {
          if (held.kind === "keys") run("paste", selection);
          else void magic.paste(held.kind);
        }}
        onPreview={setPreview}
      />
    ),
  };
}
