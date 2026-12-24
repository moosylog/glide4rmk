// The keyboard on the keymap screen: the layer heading, the canvas with its
// selection, drag-to-move, copy and paste, the key quick menu, the hover card
// and a key's details (KeyDetails.tsx). Keys are edited below it
// (KeyEditor.tsx); encoders in SideInspector.tsx; a touchpad opens its window (ui/pointing/). Several keys can be selected (useKeySelection.ts): the
// last one is the key the editor, the quick menu, copy and paste work on; arrow keys walk it (useArrowKeys.ts). Over the canvas, the clipboard bar
// (ui/clipboard/ClipboardBar.tsx) above the pill; pointing at its Paste outlines the keys a paste would overwrite.
// Lighting adds its own part (ui/canvas/part.ts, ADR 0125); who takes a press first is in canvasPresses.ts.

import { useEffect, useMemo, useRef, useState } from "react";

import type { KeyView } from "../../model/keyboard";
import { BoardWell, KeyboardCanvas } from "../KeyboardCanvas";
import type { KeyDecor, KeyboardCanvasProps } from "../KeyboardCanvas";

import { keyFace, specialKind } from "../keyface/keyFace";
import { PREFERENCES, detectOs, usePreference } from "../preferences";
import { appShortcut } from "../keyface/modifiers";
import { useFaceContext } from "../keyface/useFaceContext";
import { keyPlaceName } from "../../model/key-address";

import { useWorkbench } from "../state";
import { useUnwritten } from "../saved-file";

import { decorationAt } from "../../model/decorations";
import { keyLook } from "../keyface/keyLook";
import { RowMenu, type MenuEntry } from "../RowMenu";
import { KeyHoverCard } from "./KeyHoverCard";
import { KeyDetails } from "./KeyDetails";
import { CanvasPill } from "./CanvasPill";
import { useCanvasHint } from "./canvasHint";
import { canvasPresses } from "./canvasPresses";
import { ClipboardBar } from "../clipboard/ClipboardBar";
import { pasteBlocked, pasteLabel } from "../clipboard/clipBar";
import { useMagicClipboard } from "../clipboard/useMagicClipboard";
import { CarriedKey } from "./CarriedKey";
import { useKeyMoves } from "./useKeyMoves";
import { useArrowKeys } from "./useArrowKeys";
import { useKeySelection } from "./useKeySelection";
import { selectedKeys, selectionShowing } from "../../model/key-selection";
import { useAppearance } from "./appearanceStore";
import { useLightsOnCanvas } from "../lighting/useLightsOnCanvas";
import { cx } from "../cx";
import { useKeyClipboard } from "./useKeyClipboard";
import { usePadsOnCanvas } from "../pointing/usePadsOnCanvas";
import { TouchpadWindow } from "../pointing/TouchpadWindow";

import { useCapabilities } from "../use-capabilities";
import { useKeyText } from "../useKeyText";
import { useTerms } from "../terms";
import { keysOnLayer, useHoveredBehavior } from "../behaviors/hoveredBehavior";
import { drawnAddOns } from "../../model/boards/add-ons";

export function KeymapCenter() {
  const keyText = useKeyText();
  const { bundle, state, dispatch, io } = useWorkbench();
  const face = useFaceContext();
  const highlightSpecial = usePreference(PREFERENCES.highlightSpecialKeys);
  const shiftedEverywhere = usePreference(PREFERENCES.shiftedCharacters) === "all";
  const capabilities = useCapabilities();
  const cols = bundle.caps.num_cols;
  const layer = state.want.layers[state.view.uiLayer];
  const moves = useKeyMoves();
  const { drag, keyboardMove } = moves;
  const [keyMenu, setKeyMenu] = useState<{ x: number; y: number; key: KeyView } | null>(null);
  const [details, setDetails] = useState<{ key: KeyView; layer: number } | null>(null);
  const [hovered, setHovered] = useState<KeyView | null>(null);
  const latestStateRef = useRef(state);
  useEffect(() => {
    latestStateRef.current = state;
  });
  const pads = usePadsOnCanvas();

  // A copy or paste refused, in the pill until the next copy or paste.
  const [clipMessage, setClipMessage] = useState<string | null>(null);
  const clipboard = useKeyClipboard(latestStateRef, setClipMessage);
  const magic = useMagicClipboard();
  const term = useTerms();
  const [pastePreview, setPastePreview] = useState(false);
  const pasteTargets = useMemo(
    () => new Set(pastePreview ? clipboard.pasteTargets().map(({ row, col }) => `${row},${col}`) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pastePreview, clipboard.held, state.view.selection, state.view.uiLayer],
  );

  const lighting = useLightsOnCanvas();
  const { board } = lighting;
  const looks = useAppearance();
  // The touchpad modules this layout fits, where the board's profile places them (ADR 0028).
  const pointing = capabilities.has("pointing");
  const addOns = useMemo(() => drawnAddOns(bundle.boardProfile?.addOns ?? [], state.notes.modules, pointing), [bundle.boardProfile, state.notes.modules, pointing]);
  /** Appearance's Paint gives a key its colors, on the layer shown. */
  const paintLooks = (key: KeyView) => void io.decorate(state.view.uiLayer, [key.row * cols + key.col], looks.brush);
  const brush = lighting.presses.brush ?? (looks.painting ? paintLooks : null);
  const chosen = useKeySelection(lighting.presses.choosing, brush);
  useArrowKeys();

  const hoveredRow = useHoveredBehavior();
  const hinting = useCanvasHint();
  const unwritten = useUnwritten();
  const usedKeys = useMemo(() => (hoveredRow ? keysOnLayer(hoveredRow.places, state.view.uiLayer) : null), [hoveredRow, state.view.uiLayer]);

  const decorFor = (key: KeyView): KeyDecor => {
    const action = layer?.[key.row * cols + key.col];
    const stagedBinding = unwritten({ kind: "key", layer: state.view.uiLayer, offset: key.row * cols + key.col });
    // The face, and what GLIDE gave the key (ADR 0094): shared with the print and the picture.
    const { glyph, appearance } = keyLook({
      action,
      boardLabel: key.label,
      decoration: looks.hidden ? undefined : decorationAt(state.notes.decorations, state.view.uiLayer, key.row * cols + key.col),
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
    const keyboardMoveHint = lighting.presses.inert
      ? ""
      : keyboardMove
        ? lifted
          ? " Picked up; press Space to put it back."
          : " Press Space to swap it with this key."
        : " Press Space to pick it up and swap it with another key.";
    const among = chosen.count > 1 && chosen.has(key);
    const added = lighting.look(key, action);
    return {
      glyph,
      ariaLabel: `${keyText.layer(state.view.uiLayer)}, ${keyPlaceName(key)}: ${
        action === undefined ? "unavailable" : keyText.describe(action)
      }.${among ? ` Selected with ${chosen.count - 1} more.` : ""}${keyboardMoveHint}`,
      ariaKeyShortcuts: `Enter Space Escape Control+Enter Meta+Enter Shift+Enter${selected ? " Control+C Meta+C Control+V Meta+V" : ""}`,
      selected,
      inSelection: among && !selected,
      highlight: dropTarget,
      usedBy: usedKeys?.has(`${key.row},${key.col}`) ?? false,
      pasteTarget: pasteTargets.has(`${key.row},${key.col}`),
      lifted,
      special: highlightSpecial && action !== undefined ? specialKind(action, face) : undefined,
      appearance,
      ...added,
      staged: stagedBinding || added.staged,
    };
  };

  const presses = canvasPresses({
    part: lighting.presses,
    brush,
    chosen,
    moves,
    dispatch,
    io,
  });

  // The keys Copy in a key's menu takes: the selection when the key is in it, else the key.
  const copiedWith = (key: KeyView) => {
    const chosen = selectedKeys(state.view.selection);
    return chosen.some((each) => each.row === key.row && each.col === key.col) ? chosen : [key];
  };

  // The key's quick menu, as in GLIDE: what it is, what lighting offers, then copy, paste and clear.
  const keyMenuItems = (key: KeyView): MenuEntry[] => {
    const bound = layer?.[key.row * cols + key.col] ?? "No";
    const copying = copiedWith(key).length;
    const held = clipboard.held;
    return [
      { heading: `${keyPlaceName(key)} · ${keyText.describe(bound)}` },
      ...lighting.menu(key, () => setKeyMenu(null)),
      { id: "copy", label: copying > 1 ? term("clip.copyMany", { count: copying }) : term("clip.copyOne"), hint: appShortcut("C", detectOs()) },
      held && held.kind !== "keys"
        ? { id: "paste", label: pasteLabel(held.kind, held.count, term), disabled: true, reason: pasteBlocked(held, "keys", term) ?? undefined }
        : {
            id: "paste",
            label: (held?.count ?? 0) > 1 ? term("clip.pasteMany", { count: held?.count ?? 0 }) : term("clip.pasteOne"),
            hint: appShortcut("V", detectOs()),
          },
      ...(clipboard.styleEntry ? [clipboard.styleEntry] : []),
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
    pointingDevices: pads.devices,
    pointingDeviceDecorFor: pads.decorFor,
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
    onPointingDeviceActivate: pads.onActivate,
    addOns,
    addOnDecorFor: pads.addOnDecorFor,
    onAddOnActivate: pads.onAddOnActivate,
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
        // The touch hint takes a row of its own, so it covers no key.
        topTakesRoom={board !== null || (hinting && !clipboard.held)}
        top={
          <div className="flex flex-col items-center gap-2">
            {clipboard.held && (
              <ClipboardBar
                held={clipboard.held}
                selected={selectedKeys(state.view.selection).length}
                copied={clipboard.selectionCopied}
                onCopy={() => clipboard.run("copy", state.view.selection)}
                onPaste={() => {
                  const held = clipboard.held;
                  if (held?.kind === "keys") clipboard.run("paste", state.view.selection);
                  else if (held) void magic.paste(held.kind);
                }}
                onPreview={setPastePreview}
              />
            )}
            <CanvasPill message={moves.status(lighting.presses.inert) ?? clipMessage} hint={!clipboard.held && !board} />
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
            const selection = { type: "key" as const, row: target.row, col: target.col };
            if (id === "copy") clipboard.run(id, copiedWith(target).length > 1 ? selectionShowing(state.view.selection, target) : selection);
            else if (id === "paste" || id === "pasteStyle") clipboard.run(id, selection);
            else if (id === "details") setDetails({ key: target, layer: state.view.uiLayer });
            else if (id === "transparent") void io.setKey(state.view.uiLayer, target.row, target.col, "Transparent");
            else if (id === "clear") void io.setKey(state.view.uiLayer, target.row, target.col, "No");
          }}
        />
      )}
      {details && <KeyDetails keyView={details.key} layer={details.layer} onClose={() => setDetails(null)} />}
      <TouchpadWindow />
    </div>
  );
}
