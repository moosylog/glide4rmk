import { describe, expect, it } from "vitest";
import type { Fork, KeyAction } from "./wire";
import { emptyFork, noModifiers } from "./slots";
import { forkProblem, groupKept, heldGroups, keysUsingFork, nextSide, withGroupKept, withHeldGroup, withOutputsSwapped } from "./fork-draft";

const key = (code: string) => ({ Single: { Key: { Hid: code } } }) as KeyAction;

describe("a fork's problems", () => {
  it("asks for the key, what it becomes, and what makes it change", () => {
    const fork: Fork = emptyFork();
    expect(forkProblem(fork)).toBe("Pick the key it changes");
    expect(forkProblem({ ...fork, trigger: key("Dot") })).toBe("Pick what it becomes");
    const both = { ...fork, trigger: key("Dot"), positive_output: key("Semicolon") };
    expect(forkProblem(both)).toBe("Pick what makes it change");
    expect(forkProblem({ ...both, match_any: { ...both.match_any, modifiers: { ...both.match_any.modifiers, left_shift: true } } })).toBeNull();
  });
});

const bits = (on: Partial<ReturnType<typeof noModifiers>>) => ({ ...emptyFork().match_any, modifiers: { ...noModifiers(), ...on } });

describe("a fork's held modifiers, as its sentence names them", () => {
  it("are either side, or the one side set", () => {
    expect(heldGroups(bits({ left_shift: true, right_shift: true, right_alt: true }))).toEqual([
      { group: "alt", side: "right" },
      { group: "shift", side: "both" },
    ]);
    expect(heldGroups(bits({}))).toEqual([]);
  });

  it("are held on either side, the left or the right, or taken out", () => {
    const on = withHeldGroup(bits({}), "ctrl", "both");
    expect(on.modifiers).toMatchObject({ left_ctrl: true, right_ctrl: true });
    expect(withHeldGroup(on, "ctrl", "left").modifiers).toMatchObject({ left_ctrl: true, right_ctrl: false });
    expect(withHeldGroup(on, "ctrl", "right").modifiers).toMatchObject({ left_ctrl: false, right_ctrl: true });
    expect(withHeldGroup(on, "ctrl", null).modifiers).toEqual(noModifiers());
  });

  it("go round off, either side, left, right as a chip is clicked", () => {
    expect([undefined, "both", "left", "right"].map((side) => nextSide(side as never))).toEqual(["both", "left", "right", null]);
  });
});

describe("a fork's held modifier used up or passed on", () => {
  const held = { ...emptyFork(), match_any: bits({ left_shift: true, right_shift: true }) };
  it("is passed on for the sides it is held on", () => {
    expect(groupKept(held, "shift")).toBe(false);
    const kept = withGroupKept(held, "shift", true);
    expect(kept.kept_modifiers).toMatchObject({ left_shift: true, right_shift: true });
    expect(groupKept(kept, "shift")).toBe(true);
    expect(withGroupKept(kept, "shift", false).kept_modifiers).toEqual(noModifiers());
    const left = { ...held, match_any: bits({ left_shift: true }) };
    expect(withGroupKept(left, "shift", true).kept_modifiers).toMatchObject({ left_shift: true, right_shift: false });
  });
});

describe("the keys that use a fork", () => {
  it("are the keys that send its trigger, on every layer", () => {
    const trigger = key("Dot");
    const fork = { ...emptyFork(), trigger };
    expect(keysUsingFork([[trigger, key("A")], [key("B"), trigger, trigger]], fork)).toBe(3);
    expect(keysUsingFork([[key("A")]], fork)).toBe(0);
  });
});

describe("a fork's outputs swapping", () => {
  it("swaps what it sends with the modifiers and otherwise, keeping its key", () => {
    const fork = { ...emptyFork(), trigger: { Single: { Key: { Hid: "Dot" } } }, positive_output: { Single: { Key: { Hid: "A" } } }, negative_output: "Transparent" } as Fork;
    const swapped = withOutputsSwapped(fork);
    expect(swapped).toMatchObject({ trigger: fork.trigger, positive_output: "Transparent", negative_output: fork.positive_output });
  });
});
