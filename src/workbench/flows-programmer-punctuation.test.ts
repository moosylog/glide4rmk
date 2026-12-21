// The shipped "Programmer punctuation" Flow on the plain Glove80: forks for ; and ',
// a tap pattern for F4, each run twice.

import { beforeAll, describe, expect, it } from "vitest";
import type { Flow } from "../operations/flows";
import type { KeyAction } from "../model/wire";
import { withTestWorkbench } from "../test/harness";
import { shippedFlows } from "./flow-catalog";

let flow: Flow;
beforeAll(async () => {
  const { flows, problems } = await shippedFlows();
  expect(problems).toEqual([]);
  flow = flows.find(({ uid }) => uid === "programmer_punctuation")!;
});

const plain = (hid: string) => ({ Single: { Key: { Hid: hid } } });
const forksOf = (want: { forks: { trigger: unknown }[] }) => want.forks.filter((fork) => fork.trigger !== "No");
const places = (layer: KeyAction[], action: unknown) => layer.flatMap((each, at) => (JSON.stringify(each) === JSON.stringify(action) ? [at] : []));

describe("Programmer punctuation", () => {
  it("swaps ; and ' with forks that leave the keys as they are, and does nothing the second time", async () => {
    await withTestWorkbench({ fixture: "plain" }, { mode: "draft" }, async ({ io, state, flows }) => {
      const before = state().want.layers;
      expect(await io.runFlow(flow, { swap_semi: "yes", swap_sqt: "yes", td_f4: "no" }, flows)).toMatchObject({ ok: true });
      expect(state().want.layers).toEqual(before);
      const forks = forksOf(state().want);
      expect(forks).toHaveLength(2);
      const semi = forks.find((fork) => JSON.stringify(fork.trigger) === JSON.stringify(plain("Semicolon")))!;
      expect(semi).toMatchObject({
        negative_output: { Single: { KeyWithModifier: ["Semicolon", { left_shift: true }] } },
        positive_output: plain("Semicolon"),
        match_any: { modifiers: { left_shift: true, right_shift: true } },
        layers: 1,
      });
      expect(state().history.past).toHaveLength(1);

      const again = await io.runFlow(flow, { swap_semi: "yes", swap_sqt: "yes", td_f4: "no" }, flows);
      expect(again).toMatchObject({ ok: true, message: expect.stringContaining("Nothing was changed") });
      expect(state().history.past).toHaveLength(1);
    });
  });

  it("makes F4 a tap pattern: F4 on a tap, Alt+F4 on a double tap", async () => {
    await withTestWorkbench({ fixture: "plain" }, { mode: "draft" }, async ({ io, state, flows }) => {
      const f4 = places(state().want.layers[0], plain("F4"));
      const run = await io.runFlow(flow, { swap_semi: "no", swap_sqt: "no", td_f4: "yes" }, flows);
      expect(f4.length).toBeGreaterThan(0);
      expect(run).toMatchObject({ ok: true });
      const slot = (state().want.layers[0][f4[0]] as { Morse: number }).Morse;
      expect(state().want.morse[slot].actions).toEqual([[2, { Key: { Hid: "F4" } }], [4, { KeyWithModifier: ["F4", expect.objectContaining({ left_alt: true })] }]]);
    });
  });

  it("says so when all three are off", async () => {
    await withTestWorkbench({ fixture: "plain" }, { mode: "draft" }, async ({ io, flows }) => {
      expect(await io.runFlow(flow, { swap_semi: "no", swap_sqt: "no", td_f4: "no" }, flows)).toMatchObject({ ok: true, message: expect.stringContaining("all three options are set to No") });
    });
  });
});
