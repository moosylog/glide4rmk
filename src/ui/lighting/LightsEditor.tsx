// The panel under the board under Lights, in the key editor's own shape
// (EditorPanel): what is chosen on the left, the icon tabs, the choices on the
// right. Its Key tab gives the clicked key its light. While it is open, Paint
// and Select work on the board.

import { useEffect, useState } from "react";
import { keyAddressLabel, keyPlaceName } from "../../model/key-address";
import { selectedKeys } from "../../model/key-selection";
import { layerName } from "../layer-names";
import { EditorHeading, EditorPanel, EditorPrompt } from "../keymap/EditorPanel";
import type { EditorTab } from "../keymap/editorTabs";
import { lightView } from "../keymap/lightView";
import { keyFace } from "../keyface/keyFace";
import { useFaceContext } from "../keyface/useFaceContext";
import { useWorkbench } from "../state";
import { useTerms } from "../terms";
import { layerMetadataOf } from "../../workbench/wanted";
import { LightsKeyTab } from "./LightsKeyTab";

const TABS: readonly EditorTab[] = ["key"];

export function LightsEditor({ size }: { size: number }) {
  const { bundle, state, dispatch } = useWorkbench();
  const term = useTerms();
  const face = useFaceContext();
  const [tab, setTab] = useState<EditorTab>("key");

  useEffect(() => {
    lightView.setOpen(true);
    return () => lightView.setOpen(false);
  }, []);

  const layer = state.view.uiLayer;
  const selection = state.view.selection?.type === "key" ? state.view.selection : null;
  const key = selection ? bundle.model.keys.find((each) => each.row === selection.row && each.col === selection.col) : undefined;
  const several = selectedKeys(state.view.selection).length;
  const name = layerName(layerMetadataOf(state), layer);

  const side =
    selection && key ? (
      <EditorHeading
        glyph={keyFace(state.want.layers[layer]?.[key.row * bundle.caps.num_cols + key.col] ?? "No", state.want.morse, face)}
        title={several > 1 ? term("lights.several", { count: several }) : keyPlaceName(key)}
        detail={several > 1 ? name : `Key ${keyAddressLabel(key).replace("-", " ")} · ${name}`}
        onDone={() => dispatch({ type: "select", selection: null })}
        doneLabel={term("lights.doneKey")}
      />
    ) : (
      <EditorPrompt>{term("lights.pickKey")}</EditorPrompt>
    );

  return (
    <EditorPanel size={size} side={side} tabs={TABS} tab={tab} onTab={setTab}>
      <LightsKeyTab ledId={key?.ledId} />
    </EditorPanel>
  );
}
