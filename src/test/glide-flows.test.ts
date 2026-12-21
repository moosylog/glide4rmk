// GLIDE's shared Flows as they are (docs/todo.md 26): each runs the way GLIDE runs
// it, its jq on a MoErgo JSON layout, and the result goes through the MoErgo JSON
// round trip: parsed into GLIDE4RMK, rendered back without a template (so only what
// GLIDE4RMK holds is written) and parsed again. The table of the results is in
// docs/specs/operations-and-flows.md.

import { readdirSync, readFileSync } from "node:fs";
import { parse } from "smol-toml";
import { describe, expect, it } from "vitest";
import { parseDocument, renderDocument, type RuntimeSnapshot } from "../config/document";
import { bindChoices, readFlowFile, type FlowChoice } from "../operations/flows";
import { offlineCatalog } from "../session/offline/board";
import { openOfflineDocument } from "../session/offline/document";
import { fixtureText } from "./harness";
import { nodeJq } from "./jq";

const FOLDER = "src/test/fixtures/glide-flows";

// GLIDE's core/capabilities/applyFlow.js puts this before every script.
const GLIDE_PROLOGUE =
  '(.keymap // .) |= (.layout = (if .layout != null and .layout.keys != null and (.layout.keys | length) > 0 then .layout elif .keymap != null and .keymap.layout != null and (.keymap.layout.keys | length) > 0 then .keymap.layout else {"keys": [ range(0; 60) as $i | { "i": $i, "label": (if $i < 30 then "L_C" else "R_C" end) } ]} end))';

const BOARDS = ["go60", "glove80-ignition"] as const;

/** Flows that make a behavior and ask the person to put it on a key: the test does. */
const PUT_ON_A_KEY: Record<string, { value: string; params: { value: string | number }[] }> = {
  "app-switcher-key": { value: "&AppSwitch", params: [] },
  "app-switcher-layer": { value: "&mod_tab_chord_v2_TKZ", params: [{ value: "LALT" }, { value: 1 }] },
  "macro-wizard": { value: "&my_text", params: [] },
};

interface Layout {
  layers: unknown[];
  inputListeners?: unknown[];
  layout?: unknown;
  _flowReport?: unknown;
}

/** What one Flow did on one board; the worst first. */
type Outcome = "does not parse here" | "jq fails" | "survives with losses" | "survives";
interface Run {
  outcome: Outcome;
  before: RuntimeSnapshot;
  after?: RuntimeSnapshot;
  why?: string;
}

async function runFlow(name: string, board: (typeof BOARDS)[number]): Promise<Run> {
  const text = fixtureText(board);
  const input = JSON.parse(text) as Layout;
  const catalog = offlineCatalog(openOfflineDocument(text).board);
  const before = parseDocument(text, catalog).snapshot;
  const flow = parse(readFileSync(`${FOLDER}/${name}.flows`, "utf8")) as unknown as { script: string; param?: FlowChoice[] };
  const { program, lineOffset } = bindChoices(flow.param ?? [], {}, flow.script.replace(/\r\n/g, "\n"));
  const result = await nodeJq.run(input, `${GLIDE_PROLOGUE} | ${program}`, { lineOffset, timeoutMs: 10_000 });
  if (!result.ok) return { outcome: "jq fails", before, why: result.message };
  const output = result.output as Layout;
  delete output.layout;
  delete output._flowReport;
  const onKey = PUT_ON_A_KEY[name];
  if (onKey) (output.layers[0] as unknown[])[1] = onKey;

  let after: RuntimeSnapshot;
  try {
    after = parseDocument(JSON.stringify(output), catalog).snapshot;
  } catch (error) {
    return { outcome: "does not parse here", before, why: String(error) };
  }
  const back = renderDocument(after, catalog, "moergo-json");
  expect(parseDocument(back, catalog).snapshot, `${name} on ${board}: the second trip changes nothing`).toEqual(after);
  // The converter reads no trackpad settings (input listeners), so a change to them is gone.
  // A Flow that only renumbers the layers they name (it added a layer) changes nothing GLIDE4RMK holds.
  const settings = (layout: Layout) => JSON.stringify(layout.inputListeners ?? [], (key, value: unknown) => (key === "layers" ? undefined : value));
  const listeners = settings(output) !== settings(input);
  return { outcome: listeners ? "survives with losses" : "survives", before, after };
}

const runs = new Map<string, Promise<Run>>();
const run = (name: string, board: (typeof BOARDS)[number]) => {
  const key = `${name} ${board}`;
  const found = runs.get(key) ?? runFlow(name, board);
  runs.set(key, found);
  return found;
};

/** GLIDE's Flow → the GLIDE4RMK Flow that does its job. */
const ALREADY: Record<string, string[]> = {
  "alternative-layouts": ["shared/alternative-layouts"],
  autoshift: ["shared/autoshift"],
  "home-row-mods": ["shared/hrm-create"],
  "home-row-mods-remove": ["shared/hrm-remove"],
  "hrm-timing": ["shared/hrm-timing"],
  "mirror-halves": ["shared/mirror-halves"],
  "auto-decorate": ["shared/auto-decorate"],
  "magic-key-style": ["shared/magic-key-style"],
  "symbol-layer": ["glove80/symbol-layer", "go60/symbol-layer"],
  "number-row-symbols": ["shared/number-row-symbols"],
  "programmer-punctuation": ["shared/programmer-punctuation"],
  "macos-windows-swap": ["shared/macos-windows-swap"],
  "mouse-emulation": ["glove80/mouse-keys", "go60/mouse-keys"],
};

// What happens on [Go60, Glove80].
const OUTCOMES: Record<string, [Outcome, Outcome]> = {
  "alternative-layouts": ["survives", "survives"],
  "app-switcher-key": ["does not parse here", "does not parse here"],
  "app-switcher-layer": ["does not parse here", "does not parse here"],
  "auto-decorate": ["survives", "survives"],
  autoshift: ["survives", "survives"],
  "emoji-layer-full": ["does not parse here", "does not parse here"],
  "home-row-mods-remove": ["survives", "survives"],
  "home-row-mods": ["survives", "survives"],
  "hrm-timing": ["survives", "survives"],
  hrm_autoshift: ["does not parse here", "survives"],
  "macos-windows-swap": ["survives", "survives"],
  "macro-wizard": ["survives", "survives"],
  "magic-key-style": ["survives", "survives"],
  "mirror-halves": ["survives", "survives"],
  "mouse-emulation": ["survives with losses", "survives with losses"],
  "number-row-symbols": ["survives", "survives"],
  "oneshot-shift-dance": ["does not parse here", "does not parse here"],
  "programmer-punctuation": ["survives", "survives"],
  "shift-dance": ["does not parse here", "does not parse here"],
  "smart-keys-top-15": ["does not parse here", "does not parse here"],
  // The Glove80 fixture has no trackpad settings, so nothing changes there.
  "swap-trackpads": ["survives with losses", "survives"],
  "symbol-layer": ["survives", "survives"],
  "underglow-from-key-colors": ["survives", "survives"],
  "world-layer": ["does not parse here", "does not parse here"],
};

const names = readdirSync(FOLDER)
  .filter((file) => file.endsWith(".flows"))
  .map((file) => file.slice(0, -".flows".length))
  .sort();

describe("GLIDE's Flows as they are", () => {
  it("are all 24, each with an outcome", () => {
    expect(names).toHaveLength(24);
    expect(Object.keys(OUTCOMES).sort()).toEqual(names);
  });

  it.each(names)("%s", async (name) => {
    const [go60, glove80] = [await run(name, BOARDS[0]), await run(name, BOARDS[1])];
    expect([go60.outcome, glove80.outcome], `${go60.why ?? ""}\n${glove80.why ?? ""}`).toEqual(OUTCOMES[name]);
  });

  it("are not GLIDE4RMK Flows as written, and the ported ones have one already", () => {
    for (const name of names) {
      const read = readFlowFile(readFileSync(`${FOLDER}/${name}.flows`, "utf8"), `shared/${name}.flows`);
      expect(read.ok ? "" : read.message).toContain("is missing");
    }
    for (const file of Object.values(ALREADY).flat()) {
      expect(readFlowFile(readFileSync(`flows/${file}.flows`, "utf8"), `${file}.flows`).ok).toBe(true);
    }
  });

  // Run as written, on the MoErgo JSON, they write decorations the converter does not read.
  it("decoration and lighting Flows leave GLIDE4RMK's layout as it was", async () => {
    for (const name of ["auto-decorate", "magic-key-style", "underglow-from-key-colors"]) {
      for (const board of BOARDS) {
        const { before, after } = await run(name, board);
        expect(after, `${name} on ${board}`).toEqual(before);
      }
    }
  });
});

const macroKeys = (snapshot: RuntimeSnapshot) =>
  (snapshot.behaviors?.macros?.[0] ?? []).flatMap((step) => (typeof step === "object" && "Tap" in step && typeof step.Tap === "object" && "Key" in step.Tap ? [JSON.stringify(step.Tap.Key)] : []));
const hid = (...codes: string[]) => codes.map((code) => JSON.stringify({ Hid: code }));

describe.each(BOARDS)("what survives holds, on %s", (board) => {
  const after = async (name: string) => (await run(name, board)).after!;

  it("number-row symbols and programmer punctuation become forks", async () => {
    expect((await after("number-row-symbols")).behaviors?.forks).toHaveLength(12);
    expect((await after("programmer-punctuation")).behaviors?.forks).toHaveLength(2);
  });

  it("the symbol layer keeps its `..` key, the text macro its text", async () => {
    expect(macroKeys(await after("symbol-layer"))).toEqual(hid("Dot", "Dot"));
    expect(macroKeys(await after("macro-wizard"))).toEqual(hid("H", "E", "L", "L", "O", "Space", "W", "O", "R", "L", "D"));
  });

  it("the macOS ↔ Windows swap changes keys", async () => {
    const { before, after: swapped } = await run("macos-windows-swap", board);
    expect(swapped!.layers).not.toEqual(before.layers);
  });

  // The converter drops the parameters ZMK passes into GLIDE's Autoshift macro and
  // reads its placeholder, A. When this fails, the converter reads them.
  it("GLIDE's Autoshift layer types A on every key it covers", async () => {
    const { layers, layer_names, behaviors } = await after("autoshift");
    const layer = layers[layer_names!.findIndex((entry) => entry?.name === "Autoshift")];
    const taps = layer.flatMap((action) => (typeof action === "object" && "Morse" in action ? [action.Morse] : []));
    expect(taps.length).toBeGreaterThan(30);
    for (const index of new Set(taps)) expect(JSON.stringify(behaviors!.morses![index].actions[0][1])).toBe(JSON.stringify({ Key: { Hid: "A" } }));
  });
});
