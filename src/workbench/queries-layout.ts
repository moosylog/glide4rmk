// The layout's read-only queries: what you want, as a caller reads
// it: the keys, the layers, the combos, macros and timing profiles with their
// names, the lights per layer and the rules, and a search by name that finds
// as Pick Key's search does (`model/find.ts`). Flows read the same in `$view`
// (`flowView`). Pure.

import { KEY_ACTION } from "../model/action-catalog";
import { BEHAVIOR_KINDS, labelAt, type BehaviorKind } from "../model/behavior-labels";
import { comboIsEmpty } from "../model/combos";
import { COMBO, MACRO_OP, MORSE_PROFILE, RULE, SCENE_CELL } from "../model/item-schemas";
import { hasEveryWord, layersFound } from "../model/find";
import { about, choice, exactly, flag, integer, list, nullable, object, optional, text } from "../model/schema";
import type { WorkbenchState } from "./state";
import { describe, describedLayers, describedProfiles, type Board, type DescribedLayer, type Description } from "../operations/describe";
import { slotsOf } from "../operations/behavior-slots";
import { LAYER, NOTHING, type Query } from "./query";

/** What the layout's queries read: what you want, its notes, and the keyboard's columns. */
export interface LayoutSource {
  state: Pick<WorkbenchState, "want" | "notes">;
  cols: number;
}
const NAME = about(nullable(text()), "Its name, kept with the layout; null when it has none.");

const LAYER_KEYS = exactly<DescribedLayer>()(
  object({ index: LAYER, name: text(), keys: about(list(list(KEY_ACTION)), "Its keys row by row, each row the keyboard's columns.") }),
);

const layers = ({ state, cols }: LayoutSource) =>
  describedLayers(state.want, cols).map(({ index, name }) => ({ index, name, default: index === state.want.defaultLayer }));

const combos = ({ state }: LayoutSource) =>
  state.want.combos.flatMap((combo, slot) => (comboIsEmpty(combo) ? [] : [{ slot, name: labelAt(state.notes.labels, "combos", slot)?.name || null, combo }]));

const macros = ({ state }: LayoutSource) =>
  (state.want.macroOps ?? []).flatMap((steps, slot) => {
    if (steps.length === 0) return [];
    const label = labelAt(state.notes.labels, "macros", slot);
    return [{ slot, name: label?.name || null, description: label?.description ?? "", steps }];
  });

/** The forks or the tap patterns that are set: each one's slot, its name and its value. */
const behaviorsSet = ({ state }: LayoutSource, kind: "forks" | "morse") =>
  (slotsOf(state.want, kind) ?? []).flatMap((value, slot) => (value === null ? [] : [{ slot, name: labelAt(state.notes.labels, kind, slot)?.name || null, value }]));

const lights = ({ state }: LayoutSource, layer?: number) => state.want.scenes.filter((cell) => layer === undefined || cell.layer === layer);

/** Your behaviors whose name or description holds every word typed. */
function behaviorsFound({ state }: LayoutSource, query: string) {
  const found: { kind: BehaviorKind | "combos"; slot: number; name: string | null }[] = [];
  for (const kind of [...BEHAVIOR_KINDS, "combos"] as const) {
    const filled = kind === "combos" ? state.want.combos.map((combo) => (comboIsEmpty(combo) ? null : combo)) : (slotsOf(state.want, kind) ?? []);
    filled.forEach((value, slot) => {
      if (value === null) return;
      const label = labelAt(state.notes.labels, kind, slot);
      const name = kind === "profiles" ? (state.want.morseProfiles?.[slot]?.name ?? "") : (label?.name ?? "");
      if (hasEveryWord(`${name} ${label?.description ?? ""}`, query)) found.push({ kind, slot, name: name || null });
    });
  }
  return found;
}

const BEHAVIOR_KIND = about(choice([...BEHAVIOR_KINDS, "combos"]), "macros, morse (tap patterns), forks, profiles (tap-hold timing) or combos.");

const read = <Input, Output>(entry: Omit<Query<Input, Output>, "read"> & { read(source: LayoutSource, input: Input): Output }): Query<Input, Output> => ({
  ...entry,
  read: (source, input) => entry.read({ state: source.state, cols: source.bundle.caps.num_cols }, input),
});

export const LAYOUT_QUERIES = {
  layers: read({
    description: "The layers in use: each one's slot, its name, and which the keyboard starts on.",
    input: NOTHING,
    output: list(object({ index: LAYER, name: text(), default: about(flag(), "Whether the keyboard starts on it.") })),
    read: (source) => layers(source),
  }),
  keys: read({
    description: "What each key does, row by row as the keyboard's matrix has them, on one layer or on every layer in use.",
    input: object({ layer: optional(about(LAYER, "Only this layer; every layer in use when left out.")) }),
    output: list(LAYER_KEYS),
    read: (source, { layer }) => describedLayers(source.state.want, source.cols).filter((each) => layer === undefined || each.index === layer),
  }),
  profiles: read({
    description: "The tap-hold timing profiles, by slot and name: what a tap-hold key's third field names.",
    input: NOTHING,
    output: exactly<Description["profiles"]>()(list(object({ index: integer(0), name: text(), timing: MORSE_PROFILE }))),
    read: (source) => describedProfiles(source.state.want),
  }),
  combos: read({
    description: "The combos: keys pressed together and what they do, each by its slot, with its name.",
    input: NOTHING,
    output: list(object({ slot: integer(0), name: NAME, combo: COMBO })),
    read: (source) => combos(source),
  }),
  macros: read({
    description: "The macros: each one's slot (what a key's TriggerMacro names), name, description and steps.",
    input: NOTHING,
    output: list(object({ slot: integer(0), name: NAME, description: text(), steps: list(MACRO_OP) })),
    read: (source) => macros(source),
  }),
  lights: read({
    description: "The keys' lights set per layer: on which layer, which key's LED, and its light. Status lights are rules.",
    input: object({ layer: optional(about(LAYER, "Only this layer; every layer when left out.")) }),
    output: list(SCENE_CELL),
    read: (source, { layer }) => lights(source, layer),
  }),
  rules: read({
    description: "The condition rules, top to bottom: a key's light while its conditions hold (a layer, a lock key, the battery, the connection …).",
    input: NOTHING,
    output: list(RULE),
    read: ({ state }) => state.want.runtimeConditionalScenes,
  }),
  find: read({
    description: "Finds layers by name, and your behaviors and combos whose name or description holds every word, as the key picker's search does.",
    input: object({ text: about(text(), "What to look for.") }),
    output: object({
      layers: list(object({ index: LAYER, name: text() })),
      behaviors: list(object({ kind: BEHAVIOR_KIND, slot: integer(0), name: NAME })),
    }),
    read: (source, { text: query }) => ({
      layers: layersFound(layers(source), query).map(({ index, name }) => ({ index, name })),
      behaviors: behaviorsFound(source, query),
    }),
  }),
};

/** What a Flow reads as `$view` (ADR 0025): the description it always had
 *  (`describe`), the combos, macros, lights and rules as their queries give them, and the
 *  forks and tap patterns that are set (`forks`, `tap_patterns`: slot, name, value). */
export function flowView(source: LayoutSource, board: Board) {
  return {
    ...describe(source.state.want, board),
    combos: combos(source),
    macros: macros(source),
    forks: behaviorsSet(source, "forks"),
    tap_patterns: behaviorsSet(source, "morse"),
    lights: lights(source),
    rules: source.state.want.runtimeConditionalScenes,
  };
}
