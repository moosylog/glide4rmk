import { beforeAll, describe, expect, it } from "vitest";
import type { Flow } from "../operations/flows";
import type { Mode } from "../model/view-types";
import { shippedFlows } from "./flow-catalog";
import { findWhatYouWant, placesOffered, type WantAnswer, type WantFacts } from "./what-you-want";

let flows: Flow[];
beforeAll(async () => {
  flows = (await shippedFlows()).flows;
});

const EVERY_SECTION: Mode[] = ["keymap", "usage", "morse", "macros", "forks", "profiles", "transforms", "device"];

/** A keyboard with everything (lights, touchpads, Bluetooth, tap-hold profiles) unless told otherwise. */
function facts(over: Partial<WantFacts> & { missing?: string[] } = {}): WantFacts {
  const missing = over.missing ?? [];
  return {
    flows,
    board: { id: "glove80", cols: 18, keyCount: 80, groups: { home_row: [1, 2, 3, 4, 5, 6, 7, 8] } as never },
    has: (capability) => !missing.includes(capability),
    sections: EVERY_SECTION,
    connected: true,
    pads: [{ id: 0, label: "Left pad" }],
    ...over,
  };
}

const ids = (answers: WantAnswer[]) => answers.map(({ id }) => id);

describe("findWhatYouWant", () => {
  it("finds Flows and screens by what the person wants", () => {
    expect(ids(findWhatYouWant(facts(), "swap two keys"))[0]).toBe("swap-keys");
    expect(ids(findWhatYouWant(facts(), "home row mods"))).toContain("flow:hrm_create");
    expect(ids(findWhatYouWant(facts(), "make the touchpad scroll"))).toEqual(["touchpad:0"]);
    expect(ids(findWhatYouWant(facts(), "change the lights"))[0]).toBe("lights");
    expect(ids(findWhatYouWant(facts(), "pair a second computer"))[0]).toBe("bluetooth");
  });

  it("says where each goes", () => {
    const [touchpad] = findWhatYouWant(facts(), "touchpad");
    expect(touchpad).toMatchObject({ kind: "place", place: "touchpad", pad: "Left pad", target: { kind: "touchpad", pad: 0 } });
    const [lights] = findWhatYouWant(facts(), "lights");
    expect(lights.target).toEqual({ kind: "properties", tab: "overview" });
    const hrm = findWhatYouWant(facts(), "home row mods").find(({ id }) => id === "flow:hrm_create");
    expect(hrm?.target).toEqual({ kind: "flow", uid: "hrm_create" });
  });

  it("offers nothing for what this keyboard cannot do", () => {
    expect(ids(findWhatYouWant(facts({ missing: ["pointing"] }), "make the touchpad scroll"))).toEqual([]);
    expect(ids(findWhatYouWant(facts({ missing: ["lighting.state"] }), "change the lights"))).not.toContain("lights");
    expect(ids(findWhatYouWant(facts({ missing: ["bluetooth"] }), "bluetooth"))).not.toContain("bluetooth");
    // A Flow it cannot run (home-row mods need tap-hold profiles) is not offered either.
    expect(ids(findWhatYouWant(facts({ missing: ["behaviors.profiles"] }), "home row mods"))).not.toContain("flow:hrm_create");
    // A section it does not offer: a file has no Device screen.
    const file = facts({ connected: false, sections: EVERY_SECTION.filter((section) => section !== "device") });
    expect(ids(findWhatYouWant(file, "update firmware"))).not.toContain("device");
  });

  it("finds nothing for an empty search", () => {
    expect(findWhatYouWant(facts(), " ")).toEqual([]);
  });
});

describe("placesOffered", () => {
  it("lists every place this keyboard offers, a touchpad per pad", () => {
    const all = ids(placesOffered(facts({ pads: [{ id: 0, label: "Left" }, { id: 1, label: "Right" }] })));
    expect(all).toContain("swap-keys");
    expect(all).toContain("touchpad:1");
    expect(ids(placesOffered(facts({ sections: ["keymap"], missing: ["pointing", "lighting.state", "lighting.scenes"] })))).not.toContain("morse");
    expect(ids(placesOffered(facts({ missing: ["combos"] })))).not.toContain("combos");
    expect(ids(placesOffered(facts()))).toContain("combos");
  });
});
