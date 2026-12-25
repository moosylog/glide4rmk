// @vitest-environment happy-dom
// Review & send, discarding a layer change: a moved layer comes back with
// everything the move rewrote. The combo, the tap pattern and the fork
// that turn the moved layer on are rewritten by the move; discarding the move
// in the review window puts them back, so nothing names the slot the layer was
// moved to, and the draft is empty.

import { describe, expect, it } from "vitest";
import type { ComboDefinition, Fork, KeyAction, Morse } from "../../model/action-types";
import { glove80Board } from "../../session/mock/glove80";
import { mountWorkbench, type Mounted } from "../../test/mount";
import { draftOf } from "../../workbench/draft/base";
import { key } from "../../test/image";
import { layerMetadataOf } from "../../workbench/wanted";
import { useCheckLayoutOpen } from "../check/store";
import { ConnectionChip } from "./ConnectionChip";
import { MessageHost } from "../shared/messages/MessageHost";

const layerOn = (layer: number): KeyAction => ({ Single: { LayerOn: layer } }) as KeyAction;
const GAMES = 3;

describe("Review & send: discarding a layer change", () => {
  it("puts back the combo, the tap pattern and the fork the move rewrote", async () => {
    const [combo] = glove80Board.seedCombos!;
    const [morse] = glove80Board.seedMorse!;
    const [fork] = glove80Board.seedForks!;
    const board = {
      ...glove80Board,
      seedCombos: [{ Actions: { ...("Actions" in combo ? combo.Actions : ({} as never)), output: layerOn(GAMES) } }] as ComboDefinition[],
      seedMorse: [{ ...morse, actions: [[0b10, { Key: { Hid: "Escape" } }], [0b11, { LayerOn: GAMES }]] }] as Morse[],
      seedForks: [{ ...fork, positive_output: layerOn(GAMES) }] as Fork[],
      // Every layer reached from Base, no lights fixed to a layer: the move needs no question.
      initialDefaultLayer: 0,
      seedScenes: [], compiledScenes: [], conditionalScenes: [], seedRuntimeConditionalScenes: [],
    };
    const page = await mountWorkbench(<ConnectionChip />, { board, mode: "draft" });
    const names = layerMetadataOf(page.state())!.map((slot) => slot.name);
    const base = page.state().base;

    await page.run(async () => expect(await page.bench.io.moveLayer(GAMES, 1)).toMatchObject({ ok: true }));
    // The move rewrote all three to the slot Games now sits in.
    const want = page.state().want;
    expect(layerMetadataOf(page.state())![1].name).toBe(names[GAMES]);
    expect(JSON.stringify([want.combos[0], want.morse[0], want.forks[0]])).toContain('"LayerOn":1');

    await page.click(page.button("Review & send"));
    // One line: what the move rewrote is counted in it, with no line of its own.
    const rows = [...page.page.querySelectorAll('[aria-label="Review and send"] li')];
    expect(rows.map((li) => li.textContent)).toEqual([expect.stringMatching(/^Layers: 3 layers moved/)]);
    expect(rows[0].textContent).toContain("the moved layers' keys and lights and what names them");
    await page.click(rows[0].querySelector("button")!);

    const after = page.state().want;
    expect(after.combos[0]).toEqual(base.combos[0]);
    expect(after.morse[0]).toEqual(base.morse[0]);
    expect(after.forks[0]).toEqual(base.forks[0]);
    expect(layerMetadataOf(page.state())!.map((slot) => slot.name)).toEqual(names);
    expect(draftOf(page.state()).changes.map(({ item }) => item)).toEqual([]);
    expect(page.shows("Nothing to send: the keyboard has every change.")).toBe(true);
  });
});

const MAGIC = 2;

describe("Review & send: discarding a group Guard asks about", () => {
  it("asks before discarding the one change that keeps a layer reachable", async () => {
    const page = await mountWorkbench(
      <>
        <ConnectionChip />
        <MessageHost />
      </>,
      { board: { ...glove80Board, initialDefaultLayer: 0 }, mode: "draft" },
    );
    // The keyboard holds no way to Magic (layer 2) from Base; the draft's one key adds one back.
    const cols = page.bench.bundle.caps.num_cols;
    const ways = page.state().want.layers[0].flatMap((action, index) => (JSON.stringify(action) === JSON.stringify(layerOn(MAGIC)) ? [index] : []));
    expect(ways.length).toBeGreaterThan(0);
    for (const index of ways) await page.run(() => page.bench.dispatch({ type: "wantSet", values: [{ item: { kind: "key", layer: 0, offset: index }, value: "No" }] }));
    await page.run(async () => expect(await page.bench.io.applyBatch()).toMatchObject({ ok: true }));
    const [row, col] = [Math.floor(ways[0] / cols), ways[0] % cols];
    await page.run(async () => expect(await page.bench.io.setKey(0, row, col, layerOn(MAGIC))).toMatchObject({ ok: true }));

    await page.click(page.button("Review & send"));
    const line = page.page.querySelector('[aria-label="Review and send"] li')!;
    await page.click(line.querySelector("button")!);
    const name = layerMetadataOf(page.state())![MAGIC].name;
    await page.until(() => page.shows(`This cuts off ${name}`), "Guard's question");
    await page.click(page.button("Approve"));
    await page.until(() => draftOf(page.state()).changes.length === 0, "the group discarded");
    expect(page.state().want.layers[0][ways[0]]).toEqual("No");
  });
});

describe("Review & send: the window", () => {
  const open = async () => {
    const page = await mountWorkbench(<><ConnectionChip /><MessageHost /></>, { board: glove80Board, mode: "draft" });
    await page.run(() => page.bench.io.setKey(0, 0, 1, key("Z")));
    await page.click(page.button("Review & send"));
    return page;
  };
  const window_ = (page: Awaited<ReturnType<typeof open>>) => page.page.querySelector<HTMLDialogElement>('dialog[aria-label="Review and send"]');

  it("is a modal dialog that Escape closes", async () => {
    const page = await open();
    expect(window_(page)!.open).toBe(true);
    await page.run(() => window_(page)!.dispatchEvent(new Event("cancel", { cancelable: true })));
    expect(window_(page)).toBeNull();
    expect(draftOf(page.state()).changes).toHaveLength(1);
  });

  it("drops the whole draft with Discard all, after a yes", async () => {
    const page = await open();
    await page.click(page.button("Discard all"));
    expect(page.shows("Discard 1 change?")).toBe(true);
    await page.click(page.button("Cancel"));
    expect(draftOf(page.state()).changes).toHaveLength(1);
    await page.click(page.button("Discard all"));
    const yes = [...page.page.querySelectorAll("button")].find((one) => one.textContent === "Discard")!;
    await page.click(yes);
    await page.until(() => draftOf(page.state()).changes.length === 0, "the draft to empty");
    expect(window_(page)).toBeNull();
  });
});

describe("Review & send: the keys", () => {
  it("says what each changed key does now and after Send", async () => {
    const page = await mountWorkbench(<ConnectionChip />, { board: glove80Board, mode: "draft" });
    await page.run(() => page.bench.io.writeKeys([{ layer: 0, row: 0, col: 0, action: { Single: { Key: { Hid: "Z" } } } as KeyAction }]));
    await page.click(page.button("Review & send"));
    const [line] = [...page.page.ownerDocument.querySelectorAll('[data-testid="review-change"]')];
    expect(line.textContent).toMatch(/^Left hand · row \d, column \d: .+ → Z$/);
  });
});

describe("Review & send: what Guard finds broken", () => {
  const GuardOpen = () => (useCheckLayoutOpen() ? <p>Guard is open</p> : null);
  const open = async (key: KeyAction) => {
    const defaultLayers = glove80Board.defaultLayers.map((layer) => [...layer]);
    defaultLayers[0][1] = key;
    const page = await mountWorkbench(<><ConnectionChip /><GuardOpen /></>, { board: { ...glove80Board, defaultLayers }, mode: "draft" });
    await page.run(() => page.bench.io.setKey(0, 0, 0, "No"));
    await page.click(page.button("Review & send"));
    return page;
  };
  const notice = (page: Mounted) => page.page.querySelector('[data-testid="review-guard"]');

  it("says so and leads to Guard, and Send still sends", async () => {
    const page = await open(layerOn(9));
    expect(notice(page)?.textContent).toContain("Guard found 1 problem");
    await page.click(page.button("Open Guard"));
    expect(page.page.querySelector('[aria-label="Review and send"]')).toBeNull();
    expect(page.shows("Guard is open")).toBe(true);

    await page.click(page.button("Review & send"));
    await page.click(page.button("Send 1 change"));
    await page.until(() => !page.shows("Review & send"), "the send");
  });

  it("says nothing when nothing is broken", async () => {
    expect(notice(await open("No"))).toBeNull();
  });
});
