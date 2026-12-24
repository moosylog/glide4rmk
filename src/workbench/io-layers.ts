// The io's layers: the default layer, a layer's name (the rename_layer
// operation), and the structural operations (paste, move, delete). Those
// are operations (ADR 0019) on what you want after a fresh read, which brings
// every encoder and the layer state the rewrite needs; their result is one
// commit, sent at once in Live (all or nothing) and on Send in Draft.

import { refused, type RefusalReason } from "./io-result";
import type { WorkbenchState } from "./state";
import { partsOf, readImage, type KeyboardImage } from "../sync";
import { runOperation, type OperationFacts, type OperationResult } from "../operations";
import { errorMessage } from "../session/errors";
import { sameValue } from "../model/deep-equal";
import { applyOperation, commitValues, commitImage, factsOf, notesOfResult } from "./apply";
import { draftEditCount, pointingDraftDirty } from "./draft/selectors";
import { draftOf, readValues } from "./draft/base";
import type { IoContext, IoFeatures, IoWriteResult, WorkbenchIo } from "./io";
import { busyOf, finished, started } from "../model/busy-state";
import { layerMetadataOf } from "./wanted";
import { inDraft } from "../model/link-state";

type LayerIo = Pick<
  WorkbenchIo,
  "setDefaultLayer" | "renameLayer" | "pasteLayers" | "moveLayer" | "deleteLayer" | "refreshLayerState" | "blockLayerDelete"
>;

/** A layer operation on an image, by name and input. */
type LayerOperation = (image: KeyboardImage, facts: OperationFacts) => OperationResult;

/** Why the keyboard's layers cannot be rewritten safely now; null when they can.
 *  The side panel asks this too, so it never greys out what the io would do. */
export function unsafeToRewrite(state: WorkbenchState, features: Pick<IoFeatures, "pointingSupported" | "lightingOutputSupported">): string | null {
  if (layerMetadataOf(state) === null) return "this firmware does not support persistent layer metadata";
  if (state.want.behaviorOptions === null) {
    return "behavior options could not be read, so layer references cannot be rewritten safely";
  }
  // A keyboard without a pointing device has no overrides naming a layer; one
  // with it must have its configuration, or an override would keep the old slot.
  if (features.pointingSupported && state.want.pointing === null) {
    return "pointing configuration could not be read, so layer references cannot be rewritten safely";
  }
  if (state.reports.lighting.state !== null && !features.lightingOutputSupported) {
    return "lighting wake layers could not be read, so layer references cannot be rewritten safely";
  }
  return null;
}

/** Why a Live layer operation must wait; null when it may go. */
function liveBlocked(state: WorkbenchState): string | null {
  if (draftEditCount(state) > 0) return "apply or discard staged batch edits before editing layers";
  if (pointingDraftDirty(state)) return "apply or discard staged pointing edits before editing layers";
  const drafted = draftOf(state).changes.map(({ item }) => item.kind);
  if (drafted.includes("lighting")) return "apply or discard staged layer lighting before editing layers";
  if (drafted.includes("rules")) return "apply or discard staged conditional lighting before editing layers";
  return null;
}

export function layerIo(context: IoContext): LayerIo {
  const { session, getState, dispatch, features, draft } = context;

  const rejectLayerOperation = (reason: RefusalReason, message: string): IoWriteResult => {
    dispatch({ type: "busy", busy: finished("layer", message) });
    return refused(reason, message);
  };

  /** What you want on a fresh read, and the layers on now. */
  const wantedOnRead = async (): Promise<{ image: KeyboardImage; activeLayers: number[] }> => {
    const unsafe = unsafeToRewrite(getState(), features);
    if (unsafe) throw new Error(unsafe);
    const { layerStateComplete, activeLayers, ...read } = await readImage(session, { ...features, layerMetadata: true, ...partsOf(getState().base) });
    if (!layerStateComplete) throw new Error("complete active-layer state is required before editing layer structure");
    // The keyboard holds the read: what you want follows it where you had not changed it.
    dispatch({ type: "read", values: readValues(getState().base, read) });
    return { image: getState().want, activeLayers };
  };

  const runLayerStructure = async (operation: LayerOperation): Promise<IoWriteResult> => {
    const before = getState();
    if (busyOf(before).layerBusy) return refused("busy", "another layer operation is running");
    if (busyOf(before).lightingBusy || busyOf(before).batchBusy) {
      return rejectLayerOperation("busy", "wait for pending device writes before editing layers");
    }
    const blocked = inDraft(before) ? null : liveBlocked(before);
    if (blocked) return rejectLayerOperation("busy", blocked);
    dispatch({ type: "select", selection: null });
    dispatch({ type: "busy", busy: started("layer") });
    try {
      const { image, activeLayers } = await wantedOnRead();
      let said: string[] | undefined;
      const applied = await commitImage(context, (state) => {
        // Asked again after Guard's question: the input names layers by slot, so the layers must be the same.
        if (!sameValue(state.want.metadata, image.metadata)) return refused("busy", "the layers changed meanwhile; try again");
        const facts = { ...factsOf(state, context), activeLayers: activeLayers.filter((layer) => layer !== state.want.defaultLayer) };
        const result = operation(state.want, facts);
        if (!result.ok) return refused("invalid", result.message);
        said = result.notes;
        return { ok: true, image: result.image, layerOrder: result.layerOrder, notes: notesOfResult(result) };
      });
      if (!applied.ok) return rejectLayerOperation(applied.reason, applied.message);
      dispatch({ type: "busy", busy: finished("layer", null) });
      return said ? { ...applied, notes: said } : applied;
    } catch (error) {
      return rejectLayerOperation("failed", errorMessage(error));
    }
  };

  return {
    // The default layer decides which layers are reached, so it is judged too.
    setDefaultLayer(layer) {
      const values = [{ item: { kind: "defaultLayer" as const }, value: layer }];
      // In Draft, `draft` judges it (judgedEdit); in Live the commit does.
      return draft(values) ?? commitValues(context, values);
    },
    // A name is part of what you want: the operation, judged and undone as
    // one change, waits in Draft and goes through Send's path in Live.
    async renameLayer(layer, name) {
      if (busyOf(getState()).layerBusy) return refused("busy", "another layer operation is running");
      const result = await applyOperation(context, "rename_layer", { layer, name });
      return result.ok || result.guarded ? result : rejectLayerOperation(result.reason, result.message);
    },
    pasteLayers(text) {
      return runLayerStructure((image, facts) => runOperation("paste_layers", image, { text }, facts));
    },
    moveLayer(layer, to) {
      return runLayerStructure((image, facts) => runOperation("move_layer", image, { layer, to }, facts));
    },
    deleteLayer(layer) {
      return runLayerStructure((image, facts) => runOperation("delete_layer", image, { layer }, facts));
    },
    blockLayerDelete(message) {
      dispatch({ type: "busy", busy: finished("layer", message) });
    },
    refreshLayerState() {
      session.keymap.layerState().then(
        (snapshot) =>
          dispatch({
            type: "reported",
            part: { kind: "layers", defaultLayer: snapshot.defaultLayer, activeLayers: snapshot.activeLayers, complete: snapshot.complete },
          }),
        () => {},
      );
    },
  };
}
