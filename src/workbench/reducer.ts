// The workbench reducer: every change to the open workbench is an action, and
// topic events and read-backs from the keyboard arrive here too. This
// file has keys, key history, Draft, encoders and layers; lighting, settings and
// what the keyboard reports have their own parts (reduce-lighting.ts,
// reduce-reports.ts).

import type { WorkbenchAction, WorkbenchState } from "./state";
import { selectionWith } from "../model/key-selection";
import { followLayers } from "../model/decorations";
import { busyOf, withBusy } from "../model/busy-state";
import { withLink } from "../model/link-state";
import { withView } from "./view-state";
import { draftEditCount } from "./draft/selectors";
import { sameValue } from "../model/deep-equal";
import { reduceReported } from "./reduce-reports";
import { applyPatch, itemKey, patchBetween, withValues, type SyncItem } from "../sync";
import { recordStep, travel } from "./draft/history";
import { atBase, withBasisInUse, withStored, withWant } from "./draft/base";
import { labelsFor } from "./labels";
import { decorationsFollowing } from "./draft/layer-change";
import { notesOf, withNotes } from "./notes";
import { isLightingAction, reduceLighting } from "./reduce-lighting";

/** Where the layer on show went in a rewrite (`order`: destination → source slot). */
function movedLayer(layer: number, order: readonly number[]): number {
  const moved = order.findIndex((source) => source === layer);
  return moved >= 0 ? moved : Math.min(layer, order.length - 1);
}

/** `after` with the keys' decorations moved back with their layers, when it took a layer change back. */
function layersTakenBack(before: WorkbenchState, after: WorkbenchState): WorkbenchState {
  const decorations = decorationsFollowing(before.notes.decorations, before.want, after.want);
  return decorations === before.notes.decorations ? after : withNotes(after, { decorations });
}

/** The error a drafted item of this kind clears: a new edit is a new try. */
const ERROR_OF_KIND: Partial<Record<SyncItem["kind"], "lightingError" | "pointingError">> = {
  lighting: "lightingError",
  rules: "lightingError",
  pointing: "pointingError",
};

function withErrorsCleared(state: WorkbenchState, items: readonly SyncItem[]): WorkbenchState {
  const errors = new Set(items.flatMap(({ kind }) => ERROR_OF_KIND[kind] ?? []));
  return errors.size === 0 ? state : withBusy(state, Object.fromEntries([...errors].map((error) => [error, null])));
}

/** Edits: each changes what you want and is one step of the history (ADR 0018).
 *  Reads change it too, by following the keyboard, and are no step. */
const COMMITS = new Set<WorkbenchAction["type"]>(["wantSet", "commit", "notesSet", "batchDiscard"]);

function withStep(before: WorkbenchState, after: WorkbenchState, join: boolean): WorkbenchState {
  const changes = patchBetween(before.want, after.want);
  const notes =
    sameValue(notesOf(before), notesOf(after)) ? undefined : { before: notesOf(before), after: notesOf(after) };
  const history = recordStep(after.history, changes, join, notes);
  // An edit: what the last send left behind may be tried again.
  const batchError = changes.length > 0 ? null : busyOf(after).batchError;
  if (history === after.history && batchError === busyOf(after).batchError) return after;
  return withBusy({ ...after, history }, { batchError });
}

export function makeWorkbenchReducer() {
  const reduce = (state: WorkbenchState, act: WorkbenchAction): WorkbenchState => {
    if (isLightingAction(act)) return reduceLighting(state, act);
    return reduceRest(state, act);
  };
  return function reducer(state: WorkbenchState, act: WorkbenchAction): WorkbenchState {
    let next = reduce(state, act);
    if (next === state) return state;
    const join = act.type === "commit" && act.join === true;
    if (COMMITS.has(act.type) || join) next = withStep(state, next, join);
    return withBasisInUse(next);
  };

  function reduceRest(state: WorkbenchState, act: WorkbenchAction): WorkbenchState {
    switch (act.type) {
      case "show": {
        const { mode = state.view.mode, layer = state.view.uiLayer } = act;
        const sectionChanged = act.mode !== undefined;
        return withView(state, sectionChanged ? { mode, uiLayer: layer, selection: null, hoverLeds: null } : { uiLayer: layer });
      }
      case "select":
        return withView(state, { selection: act.selection });
      case "selectKeys":
        return withView(state, { selection: selectionWith(state.view.selection, act.keys, act.how) });
      case "historyTravel": {
        const moved = travel(state.history, act.direction);
        if (!moved) return state;
        const notes = moved.step.notes?.[act.direction === "undo" ? "before" : "after"] ?? {};
        return { ...withNotes(withWant(state, applyPatch(state.want, moved.patch)), notes), history: moved.history };
      }
      case "historyStroke":
        return { ...state, history: { ...state.history, stroke: act.open ? "open" : "none" } };
      case "linkMode": {
        // Leaving Draft needs the drafted keys, encoders and slots sent or
        // discarded, never silently written or dropped.
        if (act.mode === "live" && draftEditCount(state) > 0) return state;
        return withBusy(withLink(state, { mode: act.mode }), { batchError: null });
      }
      case "batchDiscard":
        return withBusy(layersTakenBack(state, atBase(state)), { batchError: null });
      case "wantSet":
        // Only a discard changes which layer is where this way.
        return withErrorsCleared(layersTakenBack(state, withWant(state, withValues(state.want, act.values))), act.values.map(({ item }) => item));
      case "notesLoaded": {
        const { labels } = act.notes;
        return withNotes(state, labels ? { ...act.notes, labels: labelsFor(labels, state.want) } : act.notes);
      }
      case "notesSet":
        return withNotes(state, act.notes);
      case "commit": {
        // A layer rewrite takes the keys' decorations with their layers (ADR 0094).
        const followed = act.layerOrder ? { decorations: followLayers(state.notes.decorations, act.layerOrder), ...act.notes } : act.notes;
        const next = withNotes(withWant(state, act.image), followed ?? {});
        return act.layerOrder ? withView(next, { uiLayer: movedLayer(state.view.uiLayer, act.layerOrder), selection: null }) : next;
      }
      case "draftRestore": {
        const restored = new Set(act.patch.map(({ item }) => itemKey(item)));
        const basedOn = [
          ...state.basedOn.filter(({ item }) => !restored.has(itemKey(item))),
          ...act.patch.filter(({ before }) => before !== undefined).map(({ item, before }) => ({ item, value: before })),
        ];
        return withWant({ ...state, basedOn }, applyPatch(state.want, act.patch, "after"));
      }
      case "busy":
        return withBusy(state, act.busy);
      case "read":
        return withStored(state, act.values, act.wrote, act.replaces);
      case "reported":
        return reduceReported(state, act.part);
      default:
        return state;
    }
  }
}
