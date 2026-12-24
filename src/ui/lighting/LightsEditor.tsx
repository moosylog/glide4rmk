// The panel under the board while a light tab is open, in the key editor's own
// shape (EditorPanel): what is chosen on the left, the row of tabs and the
// choices on the right. Lights on or off and their brightness sit at the left on every tab,
// under "Whole keyboard" and after a chosen key, and on Effects the effects' settings under them.
// Effects is what plays over the whole board, Light colors gives keys their
// light, Status lights is what follows the keyboard's state. The board shows what is picked before it is applied.
// While the panel is open, Paint and Select work on the board.

import { useCallback, useEffect } from "react";
import { keyPlaceName } from "../../model/key-address";
import { selectedKeys } from "../../model/key-selection";
import { layerName } from "../shared/layer-names";
import { cx } from "../shared/cx";
import { EditorHeading, EditorPanel } from "../shared/EditorPanel";
import { Button, ErrorBanner } from "../shared/kit";
import type { EditorTab } from "../shared/editorTabs";
import { lightView, useLightView } from "./lightView";
import type { LightsTab } from "../../workbench/properties-tabs";
import { keyFace } from "../shared/keyface/keyFace";
import { useFaceContext } from "../shared/keyface/useFaceContext";
import { useWorkbench } from "../shared/state";
import { useCapabilities } from "../shared/use-capabilities";
import { useTerms } from "../shared/terms";
import { layerMetadataOf } from "../../workbench/wanted";
import { useEffectsDraft, type EffectsDraft } from "../properties/useEffectsDraft";
import { EffectControls } from "./EffectControls";
import { LightsEffectsTab } from "./LightsEffectsTab";
import { LightsKeyTab, LightsLayerTools } from "./LightsKeyTab";
import { LightsPanel } from "./LightsPanel";
import { LightsStatusTab } from "./LightsStatusTab";
import { StatusLightPanel } from "./status/StatusLightPanel";
import { statusStore, useStatusStore } from "./status/statusStore";
import { useEscape } from "../shared/useEscape";
import { useEditorTabs } from "./useEditorTabs";
import { useEditorBeside } from "../shared/use-editor-beside";
import { useNarrow } from "../shared/use-phone";

/** Puts what a dragged effect slider shows on the board. */
function useShownPick(fx: EffectsDraft) {
  const { draft, sliding } = fx;
  const overlay = fx.hasOverlaySlot ? (fx.overlayDraft ?? null) : null;
  const effects = sliding && draft ? JSON.stringify({ ...draft, overlay, params: fx.blocks.map(({ effect, values }) => ({ effect, values })) }) : null;
  useEffect(() => lightView.setUnapplied({ effects: effects === null ? undefined : JSON.parse(effects) }), [effects]);
}

export function LightsEditor({ size }: { size: number }) {
  const { bundle, state, dispatch } = useWorkbench();
  const term = useTerms();
  const face = useFaceContext();
  const capabilities = useCapabilities();
  const fx = useEffectsDraft();
  useShownPick(fx);
  const showLights = useCallback((lights: { on: boolean; brightness: number } | undefined) => lightView.setUnapplied({ lights }), []);
  const otherHalf = state.reports.device.otherHalf;
  const tabs = useEditorTabs();
  const view = useLightView();
  // Stacked, the left column is over the tabs: the effects' settings go with the cards.
  const beside = useEditorBeside();
  const stacked = useNarrow() || beside;
  const tab: EditorTab = tabs.includes(view.tab) ? view.tab : "key";

  // The board follows the tab shown, which is not the stored one where it is not offered.
  useEffect(() => {
    if (view.tab !== tab) lightView.setTab(tab as LightsTab);
  }, [view.tab, tab]);

  useEffect(() => {
    lightView.setOpen(true);
    return () => lightView.setOpen(false);
  }, []);

  const layer = state.view.uiLayer;
  const selection = state.view.selection?.type === "key" ? state.view.selection : null;
  const key = selection ? bundle.model.keys.find((each) => each.row === selection.row && each.col === selection.col) : undefined;
  const several = selectedKeys(state.view.selection).length;
  const name = layerName(layerMetadataOf(state), layer);
  const picking = useStatusStore().picking;
  const cards = tab === "status" && capabilities.has("lighting.rules");
  // The way back to the whole keyboard: no key chosen, no Paint or Select, Effects.
  const back = useCallback(() => {
    statusStore.set({ picking: null, card: null });
    lightView.setBrush(null);
    lightView.setSelecting(false);
    lightView.setTab("all");
    dispatch({ type: "select", selection: null });
  }, [dispatch]);
  const away = selection !== null || view.brush !== null || view.selecting;
  // While a card waits for a key, Escape ends the wait and nothing else.
  const cancel = useCallback(() => {
    if (statusStore.get().picking === "keys") lightView.setSelecting(false);
    statusStore.set({ picking: null });
  }, []);
  useEscape(picking ? cancel : away ? back : null);

  // Effects is about the whole keyboard: the chosen key's card, and the way back
  // from it, would only push the effects down, off a phone's screen.
  const whole = tab === "all";
  const chosen =
    !whole && selection && key ? (
      <EditorHeading
        glyph={keyFace(state.want.layers[layer]?.[key.row * bundle.caps.num_cols + key.col] ?? "No", state.want.morse, face)}
        title={several > 1 ? term("lights.several", { count: several }) : keyPlaceName(key)}
        detail={name}
        onDone={back}
        doneLabel={term("lights.doneKey")}
      />
    ) : null;
  const behind =
    otherHalf === "behind" || otherHalf === "unlinked" ? (
      <p className="text-small text-warn" data-other-half-line={otherHalf}>
        {term(otherHalf === "behind" ? "send.otherHalfBehind" : "send.otherHalfUnlinked")}
      </p>
    ) : null;
  const status = cards && !stacked ? <StatusLightPanel key="status" /> : null;
  const wayBack = away && (!whole || view.brush !== null || view.selecting) && (
    <Button key="back" variant="outline" className="self-start px-2.5 py-1 text-small" data-lights-back onClick={back}>
      ← {term("lights.back")}
    </Button>
  );
  // A chosen key's heading and settings lead; what is the whole keyboard's
  // follows. Keyed, so the switch and slider stay mounted when the two swap.
  const keyboard = (
    <div key="keyboard" className={cx("flex flex-col", tab === "all" ? "gap-2" : "gap-4", chosen && "border-t border-line-soft pt-3 max-sm:pt-2")}>
      <LightsPanel onDraft={showLights} />
      {whole && !stacked && <EffectControls fx={fx} />}
      {behind}
    </div>
  );
  const side = (
    <div className={cx("flex w-full max-w-sm flex-col", tab === "all" ? "gap-2" : "gap-4 max-sm:gap-2")}>
      {chosen ? [<div key="chosen">{chosen}</div>, status, wayBack, keyboard] : [keyboard, wayBack, status]}
    </div>
  );

  return (
    <EditorPanel size={size} side={side} tightSide tabs={tabs} tab={tab} onTab={lightView.choose}>
      {/* One compact column, however wide the window: no switch or row runs across it. */}
      <div className="flex w-full max-w-3xl flex-col">
      {tab === "all" && <LightsEffectsTab fx={fx} controls={stacked ? <EffectControls fx={fx} /> : undefined} />}
      {tab === "key" && (
        <div className="flex flex-col gap-4">
          <LightsKeyTab ledId={key?.ledId} />
          <LightsLayerTools />
        </div>
      )}
      {tab === "status" && <LightsStatusTab stacked={stacked} />}
      {fx.error && <ErrorBanner message={fx.error} />}
      </div>
    </EditorPanel>
  );
}
