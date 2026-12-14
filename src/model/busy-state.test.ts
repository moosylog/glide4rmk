import { describe, expect, it } from "vitest";
import { busyOf, finished, started, withBusy, type BusyFlags } from "./busy-state";

const idle: BusyFlags = {
  batchBusy: false,
  sendProgress: null,
  batchError: null,
  layerBusy: false,
  layerError: null,
  lightingBusy: false,
  lightingError: null,
  pointingBusy: false,
  pointingError: null,
};

describe("busy flags", () => {
  it("set the flags given and keep the rest", () => {
    const state = { link: { busy: { ...idle, batchError: "1 change waits" } }, other: 1 };
    const next = withBusy(state, { lightingBusy: true });
    expect(busyOf(next)).toEqual({ ...idle, batchError: "1 change waits", lightingBusy: true });
    expect(next.other).toBe(1);
    expect(busyOf(state).lightingBusy).toBe(false);
  });

  it("say a write started and finished, each kind with its own flags", () => {
    const state = { link: { busy: { ...idle, layerError: "old", sendProgress: { step: 1, steps: 2 } } } };
    expect(busyOf(withBusy(state, started("layer")))).toEqual({ ...state.link.busy, layerBusy: true, layerError: null });
    expect(busyOf(withBusy(state, finished("pointing", "no")))).toEqual({ ...state.link.busy, pointingBusy: false, pointingError: "no" });
    // A send's progress goes with it.
    expect(busyOf(withBusy(state, started("batch")))).toEqual({ ...state.link.busy, batchBusy: true, batchError: null, sendProgress: null });
    expect(busyOf(withBusy(state, finished("batch", null))).sendProgress).toBeNull();
  });
});
