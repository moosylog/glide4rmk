// The keyboard on the keymap screen: the layer heading, the canvas with its
// selection, drag-to-move, copy and paste, the key quick menu, the hover card
// and a key's details (KeyDetails.tsx). Keys are edited below it
// (KeyEditor.tsx); encoders in SideInspector.tsx; a touchpad opens its window (ui/pointing/). Several keys can be selected (useKeySelection.ts): the
// last one is the key the editor, the quick menu, copy and paste work on; arrow keys walk it (useArrowKeys.ts). Over the canvas, the clipboard bar
// (ui/clipboard/ClipboardBar.tsx) above the pill; pointing at its Paste outlines the keys a paste would overwrite.

import { useEffect, useMemo, useRef, useState } from "react";

import type { KeyView } from "../../model/keyboard";
import { BoardWell, KeyboardCanvas } from "../KeyboardCanvas";
import type { KeyDecor, KeyboardCanvasProps } from "../KeyboardCanvas";

import { keyFace, specialKind } from "../keyface/keyFace";
import { PREFERENCES, detectOs, usePreference } from "../preferences";
import { appShortcut } from "../keyface/modifiers";
import { useFaceContext } from "../keyface/useFaceContext";
import { keyAddressLabel } from "../../model/key-address";

import { isDrafted, lightingBaseFor, lightingDraftFor } from "../../workbench";
import { useWorkbench } from "../state";
import { stagedBetween } from "../../model/lighting/compare";

import { effectAnim, effectColor } from "../lighting/decor";
import { isDark } from "../../model/lighting/effect";
import { decorationAt } from "../../model/decorations";
import { keyLook } from "../keyface/keyLook";
import { RowMenu, type MenuEntry } from "../RowMenu";
import { KeyHoverCard } from "./KeyHoverCard";
import { KeyMenuLight } from "./KeyMenuLight";
import { KeyDetails } from "./KeyDetails";
import { CanvasPill } from "./CanvasPill";
import { ClipboardBar } from "../clipboard/ClipboardBar";
import { pasteBlocked, pasteLabel } from "../clipboard/clipBar";
import { useMagicClipboard } from "../clipboard/useMagicClipboard";
import { CarriedKey } from "./CarriedKey";
import { useKeyMoves } from "./useKeyMoves";
import { useArrowKeys } from "./useArrowKeys";
import { useKeySelection } from "./useKeySelection";
import { selectedKeys, selectionShowing } from "../../model/key-selection";
import { lightView, useLightView } from "./lightView";
import { LitCanvas } from "../lighting/LitCanvas";
import { useLightsBoard } from "../lighting/useLightsBoard";
import { LightsBar } from "../lighting/LightsBar";
import { lightsDiffer, lightsShown } from "../../workbench/lights-shown";
import { cx, Segmented } from "../kit";
import { LightsButton } from "./LightsButton";
import { beginStroke } from "../draft/useHistory";
import { shownColor, type KeyLight } from "../../model/lighting/key-light";
import { useKeyLights } from "./useKeyLights";
import { cssEmissiveRgb } from "../../model/lighting/color";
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
  const layerLightingAvailable = capabilities.has("lighting.scenes") || capabilities.has("lighting.compiled");
  const [showLighting, setShowLighting] = useState(true);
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

  // The layer's staged scene, previewed under the legends so bindings and
  // lighting can be judged together; the Lights panel paints it.
  const light = useLightView();
  // The touchpad modules this layout fits, where the board's profile places them (ADR 0028).
  const pointing = capabilities.has("pointing");
  const addOns = useMemo(() => drawnAddOns(bundle.boardProfile?.addOns ?? [], state.notes.modules, pointing), [bundle.boardProfile, state.notes.modules, pointing]);
  // Under Lights the board shows what the keyboard shows (workbench/lights-shown.ts).
  const { hasLights, lightsBoard } = useLightsBoard();
  // Painting goes into your changes, so it is them the board then shows.
  const source = light.onKeyboard && !light.brush && !light.selecting && bundle.session.kind !== "offline" ? "base" : "want";
  const asked = { layer: state.view.uiLayer, preview: light.preview };
  const shownLights = useMemo(
    () => (lightsBoard ? lightsShown(state, { ...asked, source, unapplied: light.onKeyboard ? undefined : light.unapplied }) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lightsBoard, source, state.want, state.base, state.reports, state.link.tryOut, state.view.uiLayer, light.preview],
  );
  const differs = lightsBoard && lightsDiffer(state, asked);
  const chosen = useKeySelection(light.selecting ? "many" : null);
  useArrowKeys();

  const keyboardActivateKey = (key: KeyView, event: React.KeyboardEvent) => {
    if (event.key === "Escape") return moves.keyboardStep(key, event);
    if (chosen.activate(key, event)) return moves.cancelKeyboardMove();
    if (event.key === "Enter") dispatch({ type: "select", selection: { type: "key", row: key.row, col: key.col } });
    else moves.keyboardStep(key, event);
  };
  const lights = useKeyLights();
  // The lit board shows the layer's lighting whatever the switch says.
  const lit = light.open || (layerLightingAvailable && showLighting);
  // The layer's lights with the firmware's compiled cells under them, as the
  // keyboard shows them, and while trying out the try-out lights over them.
  const sceneEffects = lit ? lights.shown : null;
  const sceneStaged = useMemo(
    () =>
      lit ? stagedBetween(lightingDraftFor(state, state.view.uiLayer), lightingBaseFor(state, state.view.uiLayer)) : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lit, state.want.scenes, state.base.scenes, state.view.uiLayer],
  );

  const hoveredRow = useHoveredBehavior();
  const usedKeys = useMemo(() => (hoveredRow ? keysOnLayer(hoveredRow.places, state.view.uiLayer) : null), [hoveredRow, state.view.uiLayer]);

  const decorFor = (key: KeyView): KeyDecor => {
    const action = layer?.[key.row * cols + key.col];
    const stagedBinding = isDrafted(state, { kind: "key", layer: state.view.uiLayer, offset: key.row * cols + key.col });
    const scene =
      sceneEffects && key.ledId !== undefined ? sceneEffects.get(key.ledId) : undefined;
    // A light that is off (black) leaves the key as it is: its own face and special colour.
    const sceneEffect = scene && !isDark(scene) ? scene : undefined;
    // The face, and what GLIDE gave the key (ADR 0094): shared with the print and the picture.
    const { glyph, appearance } = keyLook({
      action,
      boardLabel: key.label,
      decoration: decorationAt(state.notes.decorations, state.view.uiLayer, key.row * cols + key.col),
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
    const keyboardMoveHint = keyboardMove
      ? lifted
        ? " Picked up; press Space to put it back."
        : " Press Space to swap it with this key."
      : " Press Space to pick it up and swap it with another key.";
    const among = chosen.count > 1 && chosen.has(key);
    return {
      glyph,
      ariaLabel: `${keyText.layer(state.view.uiLayer)}, row ${key.row}, column ${key.col}: ${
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
      ...(light.open
        ? {
            lit: litKey(key),
          }
        : { fill: sceneEffect ? effectColor(sceneEffect) : undefined, fillAnim: sceneEffect ? effectAnim(sceneEffect) : undefined }),
      staged:
        stagedBinding ||
        (key.ledId !== undefined && (sceneStaged?.has(key.ledId) ?? false)),
    };
  };

  /** Paint gives a key the Key tab's light, on the layer shown; a stroke is one undo step. */
  const paintKey = (key: KeyView, brush: KeyLight) => {
    if (key.ledId !== undefined) lights.paint(brush, key.ledId);
  };

  /** A key on the lit board: its LED's colour (a lock light lit, a battery above its level) and
   *  effect; while trying out, its try-out light over its stored one. */
  function litKey(key: KeyView): KeyDecor["lit"] {
    if (key.ledId === undefined) return {};
    const shown = lights.shownOf(key.ledId);
    const color = shownColor(shown);
    const effect = lights.shown.get(key.ledId);
    return { led: color ? cssEmissiveRgb(color) : undefined, anim: shown.kind === "color" && effect ? effectAnim(effect) : undefined };
  }

  // The keys Copy in a key's menu takes: the selection when the key is in it, else the key.
  const copiedWith = (key: KeyView) => {
    const chosen = selectedKeys(state.view.selection);
    return chosen.some((each) => each.row === key.row && each.col === key.col) ? chosen : [key];
  };

  // The key's quick menu, as in GLIDE: what it is, its light's colour on a
  // board that stores lights, then copy, paste and clear.
  const keyMenuItems = (key: KeyView): MenuEntry[] => {
    const bound = layer?.[key.row * cols + key.col] ?? "No";
    const led = lights.writable ? key.ledId : undefined;
    const copying = copiedWith(key).length;
    const held = clipboard.held;
    const light: MenuEntry[] =
      led === undefined
        ? []
        : [{ heading: term("keyLight.color") }, { key: "light", content: <KeyMenuLight led={led} lights={lights} onPicked={() => setKeyMenu(null)} /> }, "-"];
    return [
      { heading: `${keyAddressLabel(key)} · ${keyText.describe(bound)}` },
      ...light,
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
      staged: isDrafted(state, { kind: "encoder", layer: state.view.uiLayer, id: enc.id }),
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
    onKeyPointerDown: (key, event) => {
      moves.cancelKeyboardMove();
      // A secondary click opens the quick menu, which selects for itself.
      if (chosen.press(key, event) || chosen.secondary(event)) return;
      if (light.brush) {
        beginStroke(io);
        paintKey(key, light.brush);
      } else dispatch({ type: "select", selection: { type: "key", row: key.row, col: key.col } });
    },
    onKeyPointerEnter: (key, event) => {
      if (!(event.buttons & 1) || chosen.cross(key)) return;
      if (light.brush) paintKey(key, light.brush);
    },
    onKeyKeyboardActivate: keyboardActivateKey,
    onKeyFocus: moves.keyboardFocus,
    onKeyDragChange: moves.dragChange,
    keyDraggable: () => !light.brush && !chosen.dragSelects(),
    onKeyDrop: moves.dragDrop,
    onEncoderPointerDown: (enc) => {
      dispatch({ type: "select", selection: { type: "encoder", id: enc.id } });
    },
    onPointingDeviceActivate: pads.onActivate,
    addOns,
    addOnDecorFor: pads.addOnDecorFor,
    onAddOnActivate: pads.onAddOnActivate,
    onBackgroundPointerDown: () => {
      moves.cancelKeyboardMove();
      // A Paint drag can start off the keys too: it is still one stroke.
      if (light.brush) beginStroke(io);
      // Under Lights the empty board is the way back to the whole keyboard.
      else if (lightsBoard) {
        lightView.setSelecting(false);
        lightView.setTab("all");
      }
      dispatch({ type: "select", selection: null });
    },
  };

  return (
    <div
      className={cx(
        "relative flex min-h-0 flex-1 flex-col",
        // Under Lights the board shares its canvas with the Preview row, so it is given more.
        // A set height on narrow screens, where the page scrolls: the drawing needs one.
        lightsBoard ? "max-lg:h-[420px]" : "max-lg:h-[380px] max-sm:h-[290px]",
        "max-lg:flex-none",
      )}
    >
      <BoardWell
        model={bundle.model}
        flush
        topTakesRoom={lightsBoard}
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
            <CanvasPill message={moves.status() ?? clipMessage} hint={!clipboard.held && !lightsBoard} />
            {shownLights && <LightsBar shown={shownLights} differs={differs} />}
          </div>
        }
        tools={
          <>
            {hovered && !drag && !lightsBoard && <KeyHoverCard keyView={hovered} />}
            {hasLights && (
              <div title={term("lights.screenNote")}>
                <Segmented
                  layout="fit"
                  className="h-9 bg-raised shadow-2xl"
                  items={[
                    { value: "keys", label: term("lights.keys") },
                    { value: "lights", label: term("lights.lights") },
                  ]}
                  value={light.board ? "lights" : "keys"}
                  onChange={(value) => lightView.setBoard(value === "lights")}
                />
              </div>
            )}
            <LightsButton shown={layerLightingAvailable && !lightsBoard ? showLighting : undefined} onShown={setShowLighting} />
          </>
        }
      >
        {shownLights ? <LitCanvas {...canvas} shown={shownLights} /> : <KeyboardCanvas {...canvas} />}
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
          label={`Key ${keyAddressLabel(keyMenu.key)}`}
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

