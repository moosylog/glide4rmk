// "What do you want to do?", as GLIDE's (dev/ui/quickTips.js,
// dev/ui/tipSearch.js): a person says what they want in their own words and
// gets the Flows and the screens that do it, each one click away. Two kinds of
// answer, both only what this keyboard or file can do:
//   - the Flows offered for it (not those for another keyboard, nor those it
//     cannot run: operations/flows' flowNotFor);
//   - the places: a screen (a section of ui/shared/areas.ts), a Properties tab,
//     a touchpad's window, each with GLIDE-style intent words and only where
//     the section, tab or pad is offered.
// The words shown are the screen's (ui/shared/terms-want.ts, `want.<id>` and
// `want.<id>.tip`, both voices); here are only what each is found by and
// where it goes. Pure.

import type { Board } from "../operations/describe";
import { flowNotFor, type Flow } from "../operations/flows";
import { searchByIntent } from "../model/intent-search";
import type { Mode } from "../model/view-types";
import { propertiesTabsOffered, type PropertiesTab, type LightsTab } from "./properties-tabs";

/** Where an answer takes the person. */
export type WantTarget =
  | { kind: "flow"; uid: string }
  | { kind: "section"; section: Mode }
  | { kind: "properties"; tab: PropertiesTab }
  | { kind: "lights"; tab: LightsTab }
  | { kind: "touchpad"; pad: number };

/** One answer: a Flow, or a place with its term id (`want.<place>`). */
export type WantAnswer =
  | { kind: "flow"; id: string; flow: Flow; target: WantTarget }
  | { kind: "place"; id: string; place: PlaceId; pad?: string; target: WantTarget };

export interface WantFacts {
  /** The Flows shipped with the app (workbench/flow-catalog.ts). */
  flows: readonly Flow[];
  board: Board;
  has(capability: string): boolean;
  /** The sections offered (ui/shared/areas.ts' areasFor). */
  sections: readonly Mode[];
  /** A keyboard, not a file. */
  connected: boolean;
  /** The keyboard's pointing devices, by id and name. */
  pads: ReadonlyArray<{ id: number; label: string }>;
}

type Go = { section: Mode } | { tab: PropertiesTab } | { lights: LightsTab } | "touchpad";

interface Place {
  keywords: readonly string[];
  go: Go;
  /** A capability the place needs beyond its section or tab being offered. */
  needs?: string;
}

/** The places, in the order shown before a search. Keywords are the words people search with. */
const PLACES = {
  "swap-keys": { go: { section: "keymap" }, keywords: ["swap", "swap keys", "swap two keys", "two keys", "move", "move a key", "rearrange", "drag", "exchange", "colon", "semicolon"] },
  "change-key": { go: { section: "keymap" }, keywords: ["change", "change a key", "remap", "assign", "bind", "binding", "what a key does", "key", "letter", "shortcut"] },
  "hold-key": { go: { section: "keymap" }, keywords: ["hold", "held", "when held", "on hold", "modifier", "mod tap", "hold tap", "layer tap", "dual function"] },
  "key-menu": { go: { section: "keymap" }, keywords: ["right click", "long press", "context menu", "copy", "paste", "copy a key", "paste a key", "options"] },
  layers: { go: { section: "keymap" }, keywords: ["layer", "layers", "rename layer", "layer name", "move layer", "delete layer", "copy layer", "reorder"] },
  combos: { go: { section: "keymap" }, needs: "combos", keywords: ["combo", "combos", "chord", "press together", "keys together", "two keys at once", "same time", "simultaneous"] },
  morse: { go: { section: "morse" }, keywords: ["tap dance", "double tap", "doubletap", "triple tap", "tap twice", "tap pattern", "tap patterns", "morse", "second action"] },
  macros: { go: { section: "macros" }, keywords: ["macro", "macros", "type text", "text", "sequence", "string", "snippet", "type a word", "email address", "signature"] },
  forks: { go: { section: "forks" }, keywords: ["fork", "forks", "shift", "shifted", "with shift", "when shifted", "different when shifted", "conditional", "conditional key", "modifier swap"] },
  profiles: { go: { section: "profiles" }, keywords: ["timing", "tap timing", "hold timeout", "tapping term", "too fast", "too slow", "misfire", "accidental", "profile", "timeout"] },
  usage: { go: { section: "usage" }, keywords: ["behavior", "behaviors", "behaviour", "behaviours", "all behaviors", "library", "where used", "unused", "which keys use"] },
  transforms: { go: { section: "transforms" }, keywords: ["mac", "macos", "windows", "linux", "ctrl", "cmd", "command", "gui", "dual os", "swap ctrl", "operating system", "os"] },
  bluetooth: { go: { tab: "keyboard" }, needs: "bluetooth", keywords: ["bluetooth", "ble", "pair", "pairing", "computer", "host", "second computer", "forget"] },
  device: { go: { tab: "keyboard" }, keywords: ["battery", "firmware", "update", "update firmware", "diagnostics", "reset", "factory"] },
  "test-keys": { go: { tab: "testkeys" }, keywords: ["test keys", "key tester", "matrix", "stuck key", "broken key", "switch"] },
  "layout-name": { go: { tab: "details" }, keywords: ["name", "rename", "layout name", "title", "key groups", "properties", "layout properties"] },
  room: { go: { tab: "room" }, keywords: ["room", "space", "how much fits", "full", "free space", "memory", "limits", "capacity"] },
  "firmware-options": { go: { tab: "options" }, keywords: ["firmware options", "options", "debounce", "combo timeout", "settings", "keyboard wide", "timings"] },
  lights: { go: { lights: "all" }, needs: "lighting.state", keywords: ["lights", "light", "lighting", "rgb", "led", "leds", "color", "colour", "colors", "colours", "change the lights", "turn on lights", "turn off lights", "brightness", "underglow", "backlight"] },
  "layer-lights": { go: { lights: "key" }, needs: "lighting.scenes", keywords: ["layer lights", "layer color", "layer colour", "light per layer", "layer lighting", "lights per layer"] },
  "status-lights": { go: { lights: "status" }, needs: "lighting.rules", keywords: ["status", "status lights", "battery light", "caps lock", "capslock", "indicator", "connection light", "bluetooth light"] },
  effects: { go: { lights: "all" }, needs: "lighting.extension", keywords: ["effect", "effects", "animation", "breathing", "rainbow", "wave", "reactive", "rgb effect"] },
  studio: { go: { tab: "studio" }, keywords: ["rgb studio", "studio", "custom effect", "own effect", "program"] },
  touchpad: { go: "touchpad", keywords: ["touchpad", "trackpad", "pad", "scroll", "scrolling", "cursor", "pointer", "mouse", "sniper", "caret", "drag", "sensitivity", "speed", "pointing"] },
} satisfies Record<string, Place>;

export type PlaceId = keyof typeof PLACES;

const PLACE_IDS = Object.keys(PLACES) as PlaceId[];

interface Candidate {
  answer: WantAnswer;
  keywords: readonly string[];
  title: string;
}

function placeCandidates(facts: WantFacts): Candidate[] {
  const tabs = propertiesTabsOffered(facts.has, facts.connected);
  const pads = facts.has("pointing") ? facts.pads : [];
  return PLACE_IDS.flatMap((id): Candidate[] => {
    const place: Place = PLACES[id];
    if (place.needs && !facts.has(place.needs)) return [];
    const { go, keywords } = place;
    if (go === "touchpad") {
      return pads.map((pad) => ({
        answer: { kind: "place", id: `touchpad:${pad.id}`, place: id, pad: pad.label, target: { kind: "touchpad", pad: pad.id } },
        keywords: [...keywords, pad.label],
        title: "",
      }));
    }
    if ("section" in go) {
      if (!facts.sections.includes(go.section)) return [];
      return [{ answer: { kind: "place", id, place: id, target: { kind: "section", section: go.section } }, keywords, title: "" }];
    }
    if ("lights" in go) return [{ answer: { kind: "place", id, place: id, target: { kind: "lights", tab: go.lights } }, keywords, title: "" }];
    if (!tabs.includes(go.tab)) return [];
    return [{ answer: { kind: "place", id, place: id, target: { kind: "properties", tab: go.tab } }, keywords, title: "" }];
  });
}

function flowCandidates(facts: WantFacts): Candidate[] {
  return facts.flows
    .filter((flow) => flowNotFor(flow, facts.board, facts.has) === null)
    .map((flow) => ({
      answer: { kind: "flow", id: `flow:${flow.uid}`, flow, target: { kind: "flow", uid: flow.uid } },
      keywords: [...flow.keywords, flow.category, flow.subtitle],
      title: flow.title,
    }));
}

/** Every place this keyboard or file offers, in order: what shows before a search. */
export function placesOffered(facts: WantFacts): WantAnswer[] {
  return placeCandidates(facts).map(({ answer }) => answer);
}

/** The Flows and places that match what the person typed, best first; none for an empty search. */
export function findWhatYouWant(facts: WantFacts, query: string): WantAnswer[] {
  return searchByIntent([...placeCandidates(facts), ...flowCandidates(facts)], query).map(({ answer }) => answer);
}
