// The head of Key details, as GLIDE's: a picture of the key as the canvas draws
// it, its place in words, and its address.

import type { KeyAction } from "../../model/action-types";
import type { KeyDecoration } from "../../model/decorations";
import { keyPlaceName } from "../../model/key-address";
import type { KeyView } from "../../model/keyboard";
import { KeyPreview } from "../shared/canvas/KeyPreview";
import { keyLook } from "../shared/keyface/keyLook";
import { useFaceContext } from "../shared/keyface/useFaceContext";
import { useWorkbench } from "../shared/state";

/** The key's place in GLIDE's header words: a thumb is "Left hand · thumb key 4". */
function placeWords(key: KeyView): string {
  return keyPlaceName(key).replace(" thumb · key ", " hand · thumb key ");
}

export function KeyDetailsHeader({ keyView, action, decoration }: { keyView: KeyView; action: KeyAction; decoration: KeyDecoration | null }) {
  const { state } = useWorkbench();
  const face = useFaceContext();
  const { glyph, appearance } = keyLook({ action, decoration: decoration ?? undefined, morse: state.want.morse, face, shifted: false });
  const address = keyView.address?.replace("-", " ") ?? `r${keyView.row}c${keyView.col}`;
  return (
    <>
      <div className="flex size-11 shrink-0 items-center justify-center rounded-md border border-line-strong bg-cap" style={appearance && { backgroundColor: appearance.background }}>
        <KeyPreview glyph={glyph} appearance={appearance} />
      </div>
      <div className="min-w-[9rem] flex-1 leading-tight">
        <h2 className="truncate text-ui font-semibold text-ink">{placeWords(keyView)}</h2>
        <p className="truncate text-small font-medium text-mute">{`Key ${address}`}</p>
      </div>
    </>
  );
}
