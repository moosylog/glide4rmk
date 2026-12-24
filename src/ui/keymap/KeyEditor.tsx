// The key editor, below the keyboard, as in GLIDE (in EditorPanel's frame).
// Left: which key it is, the behavior it is bound to (KeyBehavior), and its
// actions as slots (On Tap; On Hold, a tap-hold; On Double Tap, a morse entry
// of its own, written by model/key-slots' plan, or the fork that makes it).
// The gear on a slot opens the key's timing (TimingPanel).
// On the Appearance tab the slots give way to one read-only line (KeySummary).
// The tabs fill the active slot: Pick Key, Switch Layer, Other Behaviors (your
// macros and tap patterns, one-shot modifiers); the light tabs beside them are the Lights panel's.
// With several keys selected it edits the
// last one.
// As in GLIDE, it follows the selection: another key (clicked, moved to by
// keyboard, or on another layer) or another slot opens the tab its value
// belongs to, with that value's tile bordered and scrolled to (pickCurrent.ts).

import { useEffect, useMemo, useRef, useState } from "react";
import type { Action, KeyAction } from "../../model/action-types";

import { keyFace } from "../shared/keyface/keyFace";
import { useFaceContext } from "../shared/keyface/useFaceContext";
import { keyPlaceName } from "../../model/key-address";
import { useUnwritten } from "../shared/saved-file";
import { useWorkbench } from "../shared/state";
import { useCapabilities } from "../shared/use-capabilities";
import { selectedKeys } from "../../model/key-selection";
import { timingInputOf } from "../../workbench/wanted";

import { showToast } from "../shared/messages/store";
import {
  morseUses,
  planSlotWrites,
  putSlot,
  swapSlots,
  slotsOf,
  type Slot,
  type SlotValues,
} from "../../model/key-slots";

import { OtherBehaviors } from "./OtherBehaviors";
import { EditorHeading, EditorPanel, EditorPrompt } from "../shared/EditorPanel";
import type { EditorTab, KeyTab } from "../shared/editorTabs";
import { lightView, useLightView } from "../lighting/lightView";
import { useEditorTabs } from "../lighting/useEditorTabs";

import { PickKey } from "./PickKey";
import { layerChoice, slotValue, tabFor } from "./pickCurrent";
import { isTapPattern, type Pick } from "./pickKey";
import { SlotList } from "./SlotList";
import { KeyBehavior } from "./KeyBehavior";
import { TimingPanel } from "./TimingPanel";
import { KeyAppearance } from "./KeyAppearance";
import { KeySummary } from "./KeySummary";
import { appearanceStore } from "./appearanceStore";
import { forkDoubleTap, keyTiming, withForkDoubleTap } from "../../model/key-behavior";
import { labelAt } from "../../model/behavior-labels";
import { SwitchLayer, type LayerKind } from "./SwitchLayer";
import { useKeyText } from "../shared/useKeyText";
import { useTerms } from "../shared/terms";
import { usePadNoun } from "../pointing/usePadsOnCanvas";

export function KeyEditor({ size = 310 }: { size?: number }) {
  const keyText = useKeyText();
  const { bundle, state, dispatch, io } = useWorkbench();
  const faceContext = useFaceContext();
  const capabilities = useCapabilities();
  const term = useTerms();
  const unwritten = useUnwritten();
  const { keyTab: tab } = useLightView();
  // Arrived by a click on a tab: it stays, rather than the tab of the value.
  const [arrived] = useState(() => lightView.get().chosen);
  const [slot, setSlot] = useState<Slot>("tap");
  const [timingOpen, setTimingOpen] = useState(false);
  const selection = state.view.selection?.type === "key" ? state.view.selection : null;
  const selectionId = selection ? `${state.view.uiLayer}:${selection.row}:${selection.col}` : null;
  const cols = bundle.caps.num_cols;
  const action: KeyAction | null = selection ? (state.want.layers[state.view.uiLayer]?.[selection.row * cols + selection.col] ?? "No") : null;
  const slots = action === null ? null : slotsOf(action, state.want.morse);
  const value = slots === null ? null : slotValue(slots, slot);
  // Another key starts on its tap, with its timing closed.
  useEffect(() => {
    setSlot("tap");
    setTimingOpen(false);
  }, [selectionId]);
  // Another key or slot opens the tab its value is picked in.
  const follow = selectionId === null ? undefined : `${selectionId}:${slot}`;
  const followed = useRef(arrived ? follow : undefined);
  useEffect(() => {
    // Appearance stays for the next key, as in GLIDE.
    if (follow !== undefined && follow !== followed.current && lightView.get().keyTab !== "appearance") lightView.setKeyTab(tabFor(value, slot) as KeyTab);
    followed.current = follow;
    // Only what is edited moves the tab, never the value changing under a pick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [follow]);
  useEffect(() => lightView.clearChosen(), []);
  // Paint ends when its tab is left.
  useEffect(() => appearanceStore.stopPainting, [tab]);
  const uses = useMemo(() => morseUses(state.want.layers), [state.want.layers]);

  const tabs = useEditorTabs();
  if (!selection || action === null || slots === null) return <IdleKeyEditor size={size} tabs={tabs} tab={tab} onTab={lightView.choose} />;

  const { row, col } = selection;
  const layer = state.view.uiLayer;
  const staged = unwritten({ kind: "key", layer, offset: row * cols + col });
  const key = bundle.model.keys.find((candidate) => candidate.row === row && candidate.col === col);
  const addressable = key ?? { row, col };
  const commit = (next: KeyAction) => io.setKey(layer, row, col, next);
  /** Writes the morse entry (when the plan has one) before the key, and stops at the first failure. */
  const apply = async (next: SlotValues | "Transparent") => {
    const writes = planSlotWrites(action, next, state.want.morse, uses, state.want.forks);
    if (!writes) {
      showToast("Not changed: this key needs a tap pattern or fork of its own, and every slot is in use", { tone: "danger" });
      return;
    }
    for (const write of writes) {
      const result =
        write.kind === "morse"
          ? await io.setSlot("morse", write.index, write.entry)
          : write.kind === "fork"
            ? await io.setSlot("forks", write.index, write.fork)
            : await commit(write.binding);
      if (!result.ok) return;
    }
  };
  // A double tap a fork makes is changed in the fork; removing it removes the fork.
  const viaFork = slots.kind === "slots" ? forkDoubleTap(action, slots.tap, state.want.forks) : null;
  const forkWrite = async (value: Action | null) => {
    if (!viaFork) return;
    if (value === null) await io.apply("delete_behavior", { kind: "forks", slot: viaFork.fork });
    else await io.setSlot("forks", viaFork.fork, withForkDoubleTap(state.want.forks[viaFork.fork], value));
  };
  const put = (target: Slot, value: Action | null) =>
    target === "doubleTap" && viaFork && slots.kind === "slots" && slots.doubleTap === null
      ? forkWrite(value)
      : apply(putSlot(slots, target, value));
  // A tap pattern is the whole key; anything else fills the slot being picked.
  const fill = (value: Pick) =>
    value === "Transparent" ? apply("Transparent") : isTapPattern(value) ? commit(value) : put(slot, value);
  const pickLayer = (kind: LayerKind, target: number) => {
    if (kind === "HoldTap") {
      void put("hold", { LayerOn: target } as Action);
      setSlot("tap");
      lightView.setKeyTab("pick");
      return;
    }
    void fill({ [kind]: target } as unknown as Action);
  };
  const glyph = keyFace(action, state.want.morse, faceContext);
  const shown = slots.kind === "slots" && viaFork && slots.doubleTap === null ? { ...slots, doubleTap: viaFork.action } : slots;
  const timed = keyTiming(action, timingInputOf(state)) !== null;
  const gearSlot: Slot | null =
    !timed || shown.kind !== "slots" ? null : shown.hold !== null ? "hold" : shown.doubleTap !== null && !viaFork ? "doubleTap" : "tap";
  const others = selectedKeys(selection).length - 1;

  const side = (
    <>
      <EditorHeading
        glyph={glyph}
        title={keyPlaceName(addressable)}
        detail={others > 0 ? term("keys.more", { count: others }) : ""}
        onDone={() => dispatch({ type: "select", selection: null })}
        doneLabel={term("lights.doneKey")}
      />

      <KeyBehavior action={action} doubleTapFork={viaFork?.fork ?? null} />

      {tab === "appearance" ? (
        <KeySummary action={action} slots={shown} />
      ) : shown.kind === "slots" ? (
        <SlotList
          slots={shown}
          active={slot}
          offerDoubleTap={capabilities.has("keys.doubleTap")}
          doubleTapVia={viaFork ? labelAt(state.notes.labels, "forks", viaFork.fork)?.name || `fork ${viaFork.fork}` : null}
          gear={gearSlot ? { slot: gearSlot, open: timingOpen, onToggle: () => setTimingOpen((open) => !open) } : null}
          onSelect={setSlot}
          onSwap={(from, to) => {
            const next = swapSlots(slots, from, to);
            if (next === null) return;
            void apply(next);
            setSlot(to);
          }}
          onClear={(target) => {
            if (target !== "tap") setSlot("tap");
            void put(target, null);
          }}
        />
      ) : (
        <p className="text-body leading-relaxed text-mute">
          {slots.kind === "transparent"
            ? "Same as the layer below. Pick an action to give this key its own."
            : slots.kind === "morse"
              ? `${keyText.describe(action)}. Edit it under Behaviors → Morse, or pick an action to replace it.`
              : typeof action === "object" && "Unknown" in action
                ? `${term("keys.unknown")}. ${term("keys.unknownNote")}`
                : `${keyText.describe(action)}. Edit it under Every action, or pick an action to replace it.`}
        </p>
      )}

      {timingOpen && gearSlot && tab !== "appearance" && (
        <TimingPanel
          key={JSON.stringify(action)}
          layer={layer}
          row={row}
          col={col}
          action={action}
          keyName={keyPlaceName(addressable)}
          onClose={() => setTimingOpen(false)}
        />
      )}

      {staged && <p className="text-small text-accent">{term(bundle.session.kind === "offline" ? "keys.changedNote" : "keys.stagedNote")}</p>}
    </>
  );

  return (
    <EditorPanel size={size} side={side} tabs={tabs} tab={tab} onTab={lightView.choose}>
      {tab === "pick" && <PickKey onPick={fill} disabled={false} current={value} follow={follow} />}
      {tab === "layer" && <SwitchLayer key={follow} onPick={pickLayer} disabled={false} current={layerChoice(value, slot)} />}
      {tab === "behaviors" && <OtherBehaviors onPick={fill} current={action} />}
      {tab === "appearance" && <KeyAppearance />}
    </EditorPanel>
  );
}

/** No key selected: the editor keeps its shape, as in GLIDE, with its tabs
 *  open and their content greyed out until a key is clicked. */
function IdleKeyEditor({
  size,
  tabs,
  tab,
  onTab,
}: {
  size: number;
  tabs: readonly EditorTab[];
  tab: EditorTab;
  onTab: (tab: EditorTab) => void;
}) {
  const none = () => {};
  const term = useTerms();
  const noun = usePadNoun();
  const side = (
    <>
      <h2 className="text-title font-bold text-ink">No key selected</h2>
      <EditorPrompt>↑ {noun ? term("hint.clickPad", { noun }) : term("hint.click")}</EditorPrompt>
    </>
  );
  return (
    <EditorPanel size={size} side={side} tabs={tabs} tab={tab} onTab={onTab}>
      {tab === "pick" && <PickKey onPick={none} disabled />}
      {tab === "layer" && <SwitchLayer onPick={none} disabled />}
      {tab === "appearance" && <KeyAppearance />}
    </EditorPanel>
  );
}
