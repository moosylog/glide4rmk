// GLIDE4RMK Guard's voice on the screen (ADR 0011): the io's judge (`guardOf`,
// workbench/guard.ts), which judges every write (workbench/guard-io.ts), speaks
// here with this board's names, a toast when it stops a change and a question
// in a window when it needs a yes; and Send asks before overwriting what the
// keyboard changed.

import { keyActionIsBound } from "../../domain";
import type { KeyAction } from "../../model/action-types";
import type { ConnectedBundle } from "../../session/bundle";
import { guardOf, ioFeaturesFor, type Judge, type WorkbenchState } from "../../workbench";
import type { SyncItem } from "../../sync";
import { keyAtPosition, keyPlaceName } from "../../model/key-address";
import { layerName } from "../shared/layer-names";
import { askConfirm, showToast } from "../shared/messages/store";
import { layerMetadataOf } from "../../workbench/wanted";
import { askRequest, overwriteRequest, stopText, type GuardNames } from "./words";

/** How Guard names layers and keys on this board. */
function namesFor(bundle: ConnectedBundle) {
  const cols = bundle.caps.num_cols;
  return (metadata: ReturnType<typeof layerMetadataOf>, layers: KeyAction[][]): GuardNames => ({
    cols,
    layerName: (layer) => layerName(metadata, layer),
    keyName: (row, col) => keyPlaceName(keyAtPosition(bundle.model.keys, { row, col })),
    keysOn: (layer) => layers[layer]?.filter(keyActionIsBound).length ?? 0,
  });
}

/** Guard's say on an operation's result: the io's judge (`guardOf`), speaking
 *  with this board's names and asking the person (ADR 0011, 0019). */
export function guardJudge(bundle: ConnectedBundle): Judge {
  const names = namesFor(bundle);
  const named = (after: { metadata: WorkbenchState["want"]["metadata"]; layers: KeyAction[][] }) =>
    names(after.metadata.length > 0 ? after.metadata : null, after.layers);
  return guardOf(bundle.caps.num_cols, {
    stopped(stops, after) {
      const text = stopText(stops, named(after));
      showToast(text, { tone: "danger", guard: true });
      return text;
    },
    ask: (asks, after) => askConfirm(askRequest(asks, named(after))),
  }, ioFeaturesFor(bundle));
}

/** Whether Send may overwrite what the keyboard changed since: a question in Guard's window. */
export function confirmOverwriteOn(bundle: ConnectedBundle): (items: SyncItem[], state: WorkbenchState) => Promise<boolean> {
  const named = namesFor(bundle);
  return (items, state) => askConfirm(overwriteRequest(items, named(layerMetadataOf(state), state.want.layers)));
}
