import { describe, expect, it } from "vitest";
import { testState } from "../test/state";
import { withView } from "./view-state";

describe("withView", () => {
  it("changes only the parts given and leaves the rest of the state alone", () => {
    const state = testState({ state: { view: { uiLayer: 2 } } });
    const next = withView(state, { selection: { type: "encoder", id: 0 } });
    expect(next.view).toEqual({ ...state.view, selection: { type: "encoder", id: 0 } });
    expect(next.view.uiLayer).toBe(2);
    expect(next.want).toBe(state.want);
  });
});
