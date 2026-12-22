// The panel under the board under Lights, in the key editor's own shape
// (EditorPanel): what is chosen on the left, the icon tabs, the choices on the
// right. Lights on or off and their brightness sit at the left on every tab.
// Effects is what plays over the whole board, Key colors gives keys their light,
// Status is what follows the keyboard's state. The board shows what is picked before it is applied.
// While the panel is open, Paint and Select work on the board.

import { useCallback, useEffect } from "react";
import { keyPlaceName } from "../../model/key-address";
import { selectedKeys } from "../../model/key-selection";
import { layerName } from "../layer-names";
import { EditorHeading, EditorPanel } from "../keymap/EditorPanel";
import { Button, ErrorBanner } from "../kit";
import type { EditorTab } from "../keymap/editorTabs";
import { lightView, useLightView } from "../keymap/lightView";
import type { LightsTab } from "../../workbench/properties-tabs";
import { keyFace } from "../keyface/keyFace";
import { useFaceContext } from "../keyface/useFaceContext";
import { useWorkbench } from "../state";
import { useTerms } from "../terms";
import { layerMetadataOf } from "../../workbench/wanted";
import { useEffectsDraft, type EffectsDraft } from "../properties/useEffectsDraft";
import { LightsEffectsTab } from "./LightsEffectsTab";
import { LightsKeyTab, LightsLayerTools } from "./LightsKeyTab";
import { LightsPanel } from "./LightsPanel";
import { LightsStatusTab } from "./LightsStatusTab";
import { useEscape } from "./useEscape";
import { useCapabilities } from "../use-capabilities";
import { usePreviewConditions } from "./usePreviewConditions";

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
  const fx = useEffectsDraft();
  useShownPick(fx);
  const showLights = useCallback((lights: { on: boolean; brightness: number } | undefined) => lightView.setUnapplied({ lights }), []);
  const capabilities = useCapabilities();
  // Also where the lights in use ask about a condition: "Show as if" is on this tab.
  const { offered } = usePreviewConditions();
  const status = capabilities.has("lighting.rules") || capabilities.has("lighting.compiled") || offered.length > 0;
  const effects = fx.draft !== null || capabilities.has("lighting.state") || capabilities.has("lighting.program");
  const otherHalf = state.reports.device.otherHalf;
  const tabs: readonly EditorTab[] = [...(effects ? (["all"] as const) : []), "key", ...(status ? (["status"] as const) : [])];
  const view = useLightView();
  const tab: EditorTab = tabs.includes(view.tab) ? view.tab : "key";
  const setTab = useCallback((next: EditorTab) => {
    // Paint keeps to its tab: a status light is painted on Status, a color on Key colors.
    const brush = lightView.get().brush;
    const shows = brush !== null && brush.kind !== "color" && brush.kind !== "off" && brush.kind !== "below";
    if (brush && next !== "all" && shows !== (next === "status")) lightView.setBrush(null);
    lightView.setTab(next as LightsTab);
  }, []);

  useEffect(() => {
    lightView.setOpen(true);
    return () => lightView.setOpen(false);
  }, []);

  const layer = state.view.uiLayer;
  const selection = state.view.selection?.type === "key" ? state.view.selection : null;
  const key = selection ? bundle.model.keys.find((each) => each.row === selection.row && each.col === selection.col) : undefined;
  const several = selectedKeys(state.view.selection).length;
  const name = layerName(layerMetadataOf(state), layer);
  // A key clicked on Effects opens Key colors, where its light is set; Status stays.
  const selected = selection ? `${selection.row}:${selection.col}` : null;
  useEffect(() => {
    const tab = lightView.get().tab;
    if (selected !== null && tab === "all") lightView.setTab("key");
  }, [selected]);

  // The way back to the whole keyboard: no key chosen, no Paint or Select, Effects.
  const back = useCallback(() => {
    lightView.setBrush(null);
    lightView.setSelecting(false);
    lightView.setTab("all");
    dispatch({ type: "select", selection: null });
  }, [dispatch]);
  const away = selection !== null || view.brush !== null || view.selecting;
  useEscape(away ? back : null);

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
  const side = (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <LightsPanel onDraft={showLights} />
      {(otherHalf === "behind" || otherHalf === "unlinked") && (
        <p className="text-small text-warn" data-other-half-line={otherHalf}>
          {term(otherHalf === "behind" ? "send.otherHalfBehind" : "send.otherHalfUnlinked")}
        </p>
      )}
      {chosen}
      {away && (!whole || view.brush !== null || view.selecting) && (
        <Button variant="outline" className="self-start px-2.5 py-1 text-small" data-lights-back onClick={back}>
          ← {term("lights.back")}
        </Button>
      )}
    </div>
  );

  return (
    <EditorPanel size={size} side={side} tabs={tabs} tab={tab} onTab={setTab}>
      {/* One compact column, however wide the window: no switch or row runs across it. */}
      <div className="flex w-full max-w-3xl flex-col">
      {tab === "all" && <LightsEffectsTab fx={fx} />}
      {tab === "key" && (
        <div className="flex flex-col gap-4">
          <LightsKeyTab ledId={key?.ledId} />
          <LightsLayerTools />
        </div>
      )}
      {tab === "status" && <LightsStatusTab ledId={key?.ledId} />}
      {fx.error && <ErrorBanner message={fx.error} />}
      </div>
    </EditorPanel>
  );
}
