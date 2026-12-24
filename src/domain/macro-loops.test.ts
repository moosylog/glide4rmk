import { describe, expect, it } from "vitest";
import type { MacroOp } from "../model/wire";
import { loopingMacros } from "./macro-loops";

const run = (macro: number, how: "Tap" | "Press" | "Release" = "Tap") => ({ [how]: { TriggerMacro: macro } }) as MacroOp;
const key = { Tap: { Key: { Hid: "A" } } } as MacroOp;

describe("macros that never end", () => {
  it("finds a macro that runs itself, and macros that run each other", () => {
    expect(loopingMacros([[key, run(0)]])).toEqual([0]);
    expect(loopingMacros([[run(1)], [run(2)], [run(0)]])).toEqual([0, 1, 2]);
    expect(loopingMacros([[], [run(1, "Press")]])).toEqual([1]);
  });

  it("lets a macro run another, and lists only the loop, not what starts it", () => {
    expect(loopingMacros([[run(1), run(1)], [key], [run(7)]])).toEqual([]);
    expect(loopingMacros([[run(1)], [run(1)]])).toEqual([1]);
  });

  it("follows the two halves around PauseForRelease", () => {
    // Releasing runs what comes after the pause: nothing here runs on the release.
    expect(loopingMacros([[run(0, "Release"), key]])).toEqual([]);
    // Press starts the other's first half only, so its second half is never reached.
    expect(loopingMacros([[run(1, "Press")], [key, "PauseForRelease", run(0, "Press")]])).toEqual([]);
    expect(loopingMacros([[run(1)], [key, "PauseForRelease", run(0, "Press")]])).toEqual([0, 1]);
  });
});
