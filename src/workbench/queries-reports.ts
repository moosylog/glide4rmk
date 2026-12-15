// The read-only queries about the open workbench rather than the layout (todo
// 76): what waits in the draft (Review & send's groups), how the layout uses
// its layers and behaviors, everything about one key, and what the keyboard
// reports: its batteries and connection, from the state; a split half, the
// cable policy and the split link's latency, asked of the keyboard as the
// Device screen asks them.

import type { BatteryStatus, ConnectionStatus, PeripheralStatus, SplitCentralLatencyState, SplitTransportState } from "../model/wire";
import { KEY_ACTION } from "../model/action-catalog";
import { deviceOf } from "../model/device-state";
import { LIGHTING_EFFECT, MORSE_PROFILE } from "../model/item-schemas";
import { inDraft } from "../model/link-state";
import { about, anyOf, choice, exactly, flag, integer, list, literal, maybe, nullable, object, optional, tagged, text } from "../model/schema";
import type { ReviewArea } from "../sync";
import { draftGroups, draftSize } from "./draft/changes";
import { buildKeyReport } from "./key-report";
import { analyzeUsage, usageInputOf, type SiteRef } from "./usage";
import { query, type QuerySource } from "./queries";

const NOTHING = object({});
const LAYER = about(integer(0), "A layer's slot, from 0.");
const SLOT = about(integer(0), "Its slot.");
const USE = about(choice(["used", "only-by-unused", "unused"]), "used; used only by behaviors nothing uses; or not used at all.");
const PLACES = about(list(text()), "The places, in words: a key (\"Layer 0 · r3c6\"), a combo, a tap pattern …");

/** Where Review & send counts a change. */
export const DRAFT_AREA = exactly<ReviewArea>()(
  choice(["keys", "encoders", "combos", "morse", "forks", "macros", "layers", "profiles", "pointing", "settings", "lighting", "lightRules", "lightingControls"]),
);

const labels = (sites: readonly SiteRef[]) => sites.map(({ label }) => label);

/** The layout's usage, read from what you want. */
function usage({ state, bundle }: QuerySource) {
  const report = analyzeUsage(usageInputOf(state.want, bundle.caps.num_cols));
  const slot = (each: { index: number; use: "used" | "only-by-unused" | "unused"; refSites: SiteRef[] }) => ({ slot: each.index, use: each.use, used_by: labels(each.refSites) });
  return {
    layers: report.layers.map((layer) => ({
      index: layer.layer,
      name: layer.name,
      bound_keys: layer.boundKeys,
      reachable: layer.reachable,
      default: layer.isDefault,
      turned_on_by: labels(layer.activatorSites),
    })),
    macros: report.macros.map(slot),
    tap_patterns: report.morse.map(slot),
    profiles: report.profiles.map((profile) => ({ ...slot(profile), name: profile.name })),
    forks: report.forks.map((fork) => ({ slot: fork.index, use: fork.use, trigger_bound: fork.triggerBound })),
    combos: report.combos.map((combo) => ({ slot: combo.index, layer: combo.layer, unbound_triggers: combo.unboundTriggers })),
    warnings: report.warnings,
  };
}

/** Everything about one key, as its Key details window shows it. */
function keyDetails({ state, bundle }: QuerySource, place: { layer: number; row: number; col: number }) {
  const cols = bundle.caps.num_cols;
  if (place.col >= cols || !state.want.layers[place.layer]?.[place.row * cols + place.col]) throw new Error(`there is no key at layer ${place.layer}, row ${place.row}, column ${place.col}`);
  const view = bundle.model.keys.find((key) => key.row === place.row && key.col === place.col);
  const report = buildKeyReport(state, cols, { ...place, address: view?.address, led: view?.ledId });
  return {
    layer: report.layer,
    row: report.row,
    col: report.col,
    address: report.address,
    led: view?.ledId ?? null,
    action: report.action,
    turns_on: report.layers,
    behaviors: report.behaviors.map(({ kind, index, name }) => ({ kind, slot: index, name })),
    combos: report.combos.map(({ index }) => index),
    reached_from: report.reachedFrom,
    light: report.light?.effect ?? null,
    timing: report.timing && {
      source: report.timing.source.kind,
      slot: report.timing.source.kind === "default" ? null : report.timing.source.index,
      profile: report.timing.profile,
      shared_by: report.timing.users,
    },
  };
}

const BATTERY = exactly<BatteryStatus>()(
  anyOf(
    literal("Unavailable"),
    tagged({ Available: object({ charge_state: choice(["Charging", "Discharging", "Unknown"]), level: maybe(about(integer(0, 100), "Percent.")) }) }),
  ),
);
const CONNECTION = exactly<ConnectionStatus>()(
  object({
    usb: choice(["Disabled", "Enabled", "Configured", "Suspended"]),
    ble: about(list(object({ state: choice(["Advertising", "Connected", "Inactive"]), bonded: flag() })), "Each Bluetooth profile, from 0."),
    selected: about(integer(0), "The Bluetooth profile in use."),
    preferred: choice(["Usb", "Ble"]),
  }),
);
const SPLIT_LINK = exactly<SplitTransportState>()(
  object({ auto: flag(), forced: choice(["Auto", "Wired", "Ble"]), cable_detected: flag(), wired_active: flag() }),
);

/** The keyboard itself, to ask: refused on a layout file, which has none. */
function keyboard({ bundle }: QuerySource) {
  if (bundle.session.kind === "offline") throw new Error("a layout file has no keyboard to ask");
  return bundle.session.device;
}

export const REPORT_QUERIES = {
  draft: query({
    description: "What waits in the draft for send, grouped as Review & send shows it, and whether changes wait for send (Draft) or go at once (Live).",
    input: NOTHING,
    output: object({
      mode: choice(["draft", "live"]),
      waiting: about(integer(0), "How many changes wait."),
      groups: list(object({ area: DRAFT_AREA, layer: optional(LAYER), count: about(integer(0), "How many keys, slots or LEDs it changes.") })),
    }),
    read: ({ state }) => {
      const groups = draftGroups(state);
      return {
        mode: inDraft(state) ? ("draft" as const) : ("live" as const),
        waiting: draftSize(groups),
        groups: groups.map(({ area, layer, count }) => ({ area, ...(layer === undefined ? {} : { layer }), count })),
      };
    },
  }),
  usage: query({
    description: "How the layout uses its layers and behaviors: what turns each layer on, which macros, tap patterns, profiles and forks are used and by what, and what looks wrong.",
    input: NOTHING,
    output: object({
      layers: list(object({ index: LAYER, name: text(), bound_keys: integer(0), reachable: flag(), default: flag(), turned_on_by: PLACES })),
      macros: list(object({ slot: SLOT, use: USE, used_by: PLACES })),
      tap_patterns: list(object({ slot: SLOT, use: USE, used_by: PLACES })),
      profiles: list(object({ slot: SLOT, name: text(), use: USE, used_by: PLACES })),
      forks: list(object({ slot: SLOT, use: USE, trigger_bound: about(flag(), "Whether its trigger is on a key.") })),
      combos: list(object({ slot: SLOT, layer: nullable(LAYER), unbound_triggers: about(integer(0), "Trigger keys no key does.") })),
      warnings: list(text()),
    }),
    read: usage,
  }),
  key: query({
    description: "Everything about one key: what it does, the layers it turns on, the behaviors and combos it is part of, the keys that reach its layer, its light and its tap-hold timing.",
    input: object({ layer: LAYER, row: about(integer(0), "The key's row in the matrix."), col: about(integer(0), "The key's column in the matrix.") }),
    output: object({
      layer: object({ index: LAYER, name: text() }),
      row: integer(0),
      col: integer(0),
      address: about(nullable(text()), "The board's name for the key's place (RH-C1R3), when it has one."),
      led: about(nullable(integer(0)), "Its LED, when it has one."),
      action: KEY_ACTION,
      turns_on: about(list(LAYER), "The layers it turns on or off."),
      behaviors: list(object({ kind: choice(["morse", "macro", "profile", "fork"]), slot: SLOT, name: nullable(text()) })),
      combos: about(list(SLOT), "The combos it is part of on its layer."),
      reached_from: about(
        list(anyOf(object({ layer: LAYER, row: integer(0), col: integer(0), action: KEY_ACTION }), object({ combo: SLOT }))),
        "The keys and combos that turn its layer on.",
      ),
      light: about(nullable(LIGHTING_EFFECT), "Its light on its layer, as you want it."),
      timing: nullable(
        object({
          source: about(choice(["default", "profile", "morse"]), "Whose timing: the keyboard's default, a profile's or a tap pattern's own."),
          slot: nullable(integer(0)),
          profile: MORSE_PROFILE,
          shared_by: about(integer(0), "How many keys use this timing."),
        }),
      ),
    }),
    read: keyDetails,
  }),
  battery: query({
    description: "The batteries as the keyboard last reported them: the keyboard (or its central half) and its other half.",
    input: NOTHING,
    output: object({ keyboard: BATTERY, other_half: about(BATTERY, "Read when the keyboard was opened.") }),
    read: ({ state }) => ({ keyboard: deviceOf(state).battery, other_half: deviceOf(state).peripheralBattery }),
  }),
  connection: query({
    description: "How the keyboard is connected, as it last reported: USB, each Bluetooth profile, and the split link between its halves.",
    input: NOTHING,
    output: object({ connection: nullable(CONNECTION), split_link: about(nullable(SPLIT_LINK), "Null without an automatic wired or Bluetooth split link.") }),
    read: ({ state }) => ({ connection: deviceOf(state).connection, split_link: deviceOf(state).splitTransport }),
  }),
  split_half: query({
    description: "Asks the keyboard whether one of its split halves is linked, and its battery.",
    input: object({ slot: about(integer(0), "The half, from 0.") }),
    output: exactly<PeripheralStatus>()(object({ connected: flag(), battery: BATTERY })),
    read: (source, { slot }) => keyboard(source).peripheralStatus(slot),
  }),
  follow_cable: query({
    description: "Asks the keyboard whether plugging in USB moves typing to it, and unplugging hands it back to Bluetooth.",
    input: NOTHING,
    output: flag(),
    read: (source) => keyboard(source).autoSwitchTransport(),
  }),
  split_latency: query({
    description: "Asks the keyboard how often its central half polls the other one, on power and on battery, and what it uses now.",
    input: NOTHING,
    output: exactly<SplitCentralLatencyState>()(
      object({
        policy: object({ powered: integer(0), battery: integer(0), override_latency: maybe(integer(0)) }),
        powered: flag(),
        effective: integer(0),
      }),
    ),
    read: (source) => keyboard(source).splitCentralLatency(),
  }),
};
