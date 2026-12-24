// The keyboard on the keymap screen: the layer heading, the canvas with its
// selection and drag-to-move, the key quick menu, the hover card and a key's
// details (KeyDetails.tsx). Keys are edited below it (KeyEditor.tsx); encoders
// in SideInspector.tsx. Several keys can be selected (useKeySelection.ts): the
// last one is the key the editor and the quick menu work on; arrow keys walk
// it (useArrowKeys.ts).
// The features (lights, clipboard, touchpads, appearance, behaviors) each add a
// part of their own (ui/shared/canvas/part.ts, ADR 0125), combined here with
// canvasParts.ts; who takes a press first is in canvasPresses.ts.

import { useState } from "react";

import type { KeyView } from "../../model/keyboard";
import { BoardWell, KeyboardCanvas } from "../shared/KeyboardCanvas";
import type { KeyDecor, KeyboardCanvasProps } from "../shared/KeyboardCanvas";

import { keyFace, specialKind } from "../shared/keyface/keyFace";
import { PREFERENCES, usePreference } from "../shared/preferences";
import { useFaceContext } from "../shared/keyface/useFaceContext";
import { keyPlaceName } from "../../model/key-address";

import { useWorkbench } from "../shared/state";
import { usePhone } from "../shared/use-phone";
import { useUnwritten } from "../shared/saved-file";

import { keyLook } from "../shared/keyface/keyLook";
import { RowMenu, type MenuEntry } from "../shared/RowMenu";
import { KeyHoverCard } from "./KeyHoverCard";
import { KeyDetails } from "./KeyDetails";
import { CanvasPill } from "./CanvasPill";
import { useCanvasHint } from "./canvasHint";
import { combineParts } from "./canvasParts";
import { canvasPresses, pressesInOrder } from "./canvasPresses";
import { useClipboardOnCanvas } from "../clipboard/useClipboardOnCanvas";
import { CarriedKey } from "./CarriedKey";
import { useKeyMoves } from "./useKeyMoves";
import { useArrowKeys } from "./useArrowKeys";
import { useKeySelection } from "./useKeySelection";
import { selectionShowing } from "../../model/key-selection";
import { useAppearanceOnCanvas } from "./useAppearanceOnCanvas";
import { useLightsOnCanvas } from "../lighting/useLightsOnCanvas";
import { cx } from "../shared/cx";
import { usePadsOnCanvas } from "../pointing/usePadsOnCanvas";

import { useKeyText } from "../shared/useKeyText";
import { useTerms } from "../shared/terms";
import { useBehaviorsOnCanvas } from "../behaviors/useBehaviorsOnCanvas";

export function KeymapCenter() {
  const keyText = useKeyText();
  const { bundle, state, dispatch, io } = useWorkbench();
  const face = useFaceContext();
  const highlightSpecial = usePreference(PREFERENCES.highlightSpecialKeys);
  const shiftedEverywhere = usePreference(PREFERENCES.shiftedCharacters) === "all";
  const cols = bundle.caps.num_cols;
  const layer = state.want.layers[state.view.uiLayer];
  const moves = useKeyMoves();
  const { drag, keyboardMove } = moves;
  const [keyMenu, setKeyMenu] = useState<{ x: number; y: number; key: KeyView } | null>(null);
  const [details, setDetails] = useState<{ key: KeyView; layer: number } | null>(null);
  const [hovered, setHovered] = useState<KeyView | null>(null);
  const term = useTerms();

  const lighting = useLightsOnCanvas();
  const appearance = useAppearanceOnCanvas();
  const parts = combineParts([useBehaviorsOnCanvas(), usePadsOnCanvas(), appearance, lighting, useClipboardOnCanvas()]);
  const { board } = parts;
  const claims = pressesInOrder({ lighting: lighting.presses, appearance: appearance.presses });
  const chosen = useKeySelection(claims.choosing, claims.brush);
  useArrowKeys();

  const hinting = useCanvasHint();
  const phone = usePhone();
  const unwritten = useUnwritten();

  const decorFor = (key: KeyView): KeyDecor => {
    const action = layer?.[key.row * cols + key.col];
    const stagedBinding = unwritten({ kind: "key", layer: state.view.uiLayer, offset: key.row * cols + key.col });
    // Shared with the print and the picture.
    const { glyph, appearance } = keyLook({
      action,
      boardLabel: key.label,
      decoration: parts.decoration(key),
      morse: state.want.morse,
      face,
      shifted: shiftedEverywhere || state.view.uiLayer === 0,
    });
    const selected =
      state.view.selection?.type === "key" &&
      state.view.selection.row === key.row &&
      state.view.selection.col === key.col;
    const moveDestination = drag?.destination ?? keyboardMove?.destination;
    const dropTarget =
      moveDestination?.row === key.row && moveDestination.col === key.col;
    const source = drag?.source ?? keyboardMove?.source;
    const lifted = source?.row === key.row && source.col === key.col;
    const keyboardMoveHint = claims.inert
      ? ""
      : keyboardMove
        ? lifted
          ? " Picked up; press Space to put it back."
          : " Press Space to swap it with this key."
        : " Press Space to pick it up and swap it with another key.";
    const among = chosen.count > 1 && chosen.has(key);
    const added = parts.look(key, action);
    return {
      glyph,
      ariaLabel: `${keyText.layer(state.view.uiLayer)}, ${keyPlaceName(key)}: ${
        action === undefined ? "unavailable" : keyText.describe(action)
      }.${among ? ` Selected with ${chosen.count - 1} more.` : ""}${keyboardMoveHint}`,
      ariaKeyShortcuts: ["Enter Space Escape Control+Enter Meta+Enter Shift+Enter", ...(selected ? parts.shortcuts : [])].join(" "),
      selected,
      inSelection: among && !selected,
      highlight: dropTarget,
      lifted,
      special: highlightSpecial && action !== undefined ? specialKind(action, face) : undefined,
      appearance,
      ...added,
      staged: stagedBinding || added.staged,
    };
  };

  const presses = canvasPresses({ part: claims, chosen, moves, dispatch, io });

  // The key's quick menu, as in GLIDE: what it is, what the features offer, then clear.
  const keyMenuItems = (key: KeyView): MenuEntry[] => {
    const bound = layer?.[key.row * cols + key.col] ?? "No";
    return [
      { heading: `${keyPlaceName(key)} · ${keyText.describe(bound)}` },
      ...parts.menu(key, () => setKeyMenu(null)),
      { id: "details", label: term("keyMenu.details") },
      "-",
      {
        id: "transparent",
        label: term("keyMenu.transparent"),
        disabled: bound === "Transparent",
        reason: "It already is",
      },
      { id: "clear", label: term("keyMenu.clear"), danger: true, disabled: bound === "No", reason: "It does nothing already" },
    ];
  };

  const canvas: KeyboardCanvasProps = {
    model: bundle.model,
    className: "h-full w-full",
    decorFor,
    encoderDecorFor: (enc) => ({
      selected:
        state.view.selection?.type === "encoder" &&
        state.view.selection.id === enc.id,
      staged: unwritten({ kind: "encoder", layer: state.view.uiLayer, id: enc.id }),
    }),
    onKeyContextMenu: (key, event) => {
      dispatch({ type: "select", selection: selectionShowing(state.view.selection, key) });
      // From the keyboard (the menu key, Shift+F10) there is no pointer: open by the key.
      const fromKeyboard = event.clientX === 0 && event.clientY === 0;
      const box = (event.currentTarget as Element).getBoundingClientRect();
      setKeyMenu(
        fromKeyboard ? { x: box.left, y: box.bottom + 4, key } : { x: event.clientX, y: event.clientY, key },
      );
    },
    onKeyHover: setHovered,
    ...presses,
    onKeyFocus: moves.keyboardFocus,
    onKeyDragChange: moves.dragChange,
    onKeyDrop: moves.dragDrop,
    onEncoderPointerDown: (enc) => {
      dispatch({ type: "select", selection: { type: "encoder", id: enc.id } });
    },
    ...parts.devices,
  };

  return (
    <div
      className={cx(
        "relative flex min-h-0 flex-1 flex-col",
        // A part's board shares the canvas with the bar above it, so it is given more.
        // A set height on narrow screens, where the page scrolls: the drawing needs one.
        board ? "max-lg:h-[420px]" : "max-lg:h-[380px] max-sm:h-[290px]",
        "max-lg:flex-none",
      )}
    >
      <BoardWell
        model={bundle.model}
        flush
        // The touch hint takes a row of its own, and so does a bar on a phone, so neither covers a key.
        topTakesRoom={board !== null || (parts.bars.length === 0 ? hinting : phone)}
        top={
          <div className="flex flex-col items-center gap-2">
            {parts.bars}
            <CanvasPill message={moves.status(claims.inert) ?? parts.message} hint={parts.bars.length === 0 && !board} />
            {board?.bar}
          </div>
        }
        tools={
          <>
            {hovered && !drag && !board && <KeyHoverCard keyView={hovered} />}
            {board?.tools}
          </>
        }
      >
        {board ? board.draw(canvas) : <KeyboardCanvas {...canvas} />}
      </BoardWell>
      {drag && moves.carry && (
        <CarriedKey
          carry={moves.carry}
          glyph={keyFace(layer?.[drag.source.row * cols + drag.source.col] ?? "No", state.want.morse, face)}
          over={drag.destination !== null}
        />
      )}
      {keyMenu && (
        <RowMenu
          x={keyMenu.x}
          y={keyMenu.y}
          label={keyPlaceName(keyMenu.key)}
          width={250}
          items={keyMenuItems(keyMenu.key)}
          onClose={() => setKeyMenu(null)}
          onAction={(id) => {
            const target = keyMenu.key;
            if (id === "details") setDetails({ key: target, layer: state.view.uiLayer });
            else if (id === "transparent") void io.setKey(state.view.uiLayer, target.row, target.col, "Transparent");
            else if (id === "clear") void io.setKey(state.view.uiLayer, target.row, target.col, "No");
          }}
        />
      )}
      {details && <KeyDetails keyView={details.key} layer={details.layer} onClose={() => setDetails(null)} />}
      {parts.windows}
    </div>
  );
}
