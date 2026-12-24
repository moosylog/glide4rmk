// @vitest-environment happy-dom
// Every Apply says where it writes (a behavior, key timing, a colour
// everywhere): the keyboard, the draft or the layout, as the change will go.
// The lights have no Apply: a pick is stored at once (ADR 0103).

import { describe, expect, it } from "vitest";
import { glove80Board } from "../../session/mock/glove80";
import { mountWorkbench, type MountOptions } from "../../test/mount";
import { termFor } from "../shared/terms";
import { useApplyLabel } from "./useApplyLabel";

function Label() {
  return <span data-label>{useApplyLabel()}</span>;
}

const label = async (options: MountOptions) => (await mountWorkbench(<Label />, options)).page.querySelector("[data-label]")?.textContent;

describe("what Apply says", () => {
  it("in Live: the keyboard", async () => {
    expect(await label({ board: glove80Board, mode: "live" })).toBe(termFor("apply.keyboard", "technical"));
  });

  it("in Draft: the draft", async () => {
    expect(await label({ board: glove80Board, mode: "draft" })).toBe(termFor("apply.draft", "technical"));
  });

  it("in a file: the layout", async () => {
    expect(await label({ fixture: "plain", mode: "draft" })).toBe(termFor("apply.layout", "technical"));
  });
});
