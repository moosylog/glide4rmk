import { describe, expect, it } from "vitest";
import { renderInWorkbench } from "../../test/workbench";
import { GLOVE80_ADD_ONS, GO60_ADD_ONS } from "../../model/boards/add-ons";
import type { BoardProfile } from "../../model/boards/profiles";
import { AddOnsSection } from "./AddOnsSection";

// A keyboard with pointing, whose profile has these places.
const profile = (addOns: BoardProfile["addOns"]) => ({ boardProfile: { addOns } as BoardProfile, image: { pointing: { revision: 1, device_count: 0, devices: [], override_count: 0, overrides: [] } } });
// A test profile: the Glove80's places, as a build that drives them would name them.
const DRIVEN = GLOVE80_ADD_ONS.map((place, i) => ({ ...place, deviceId: i }));

describe("Layout properties: add-ons", () => {
  it("switches driven touchpad modules for this layout", () => {
    const html = renderInWorkbench(<AddOnsSection label="" />, { bundle: profile(DRIVEN), state: { notes: { modules: ["rh-cirque"] } } });
    expect(html).toContain("Left touchpad");
    expect(html).toMatch(/role="switch" aria-checked="false"[\s\S]*Left touchpad[\s\S]*Not fitted/);
    expect(html).toMatch(/role="switch" aria-checked="true"[\s\S]*Right touchpad[\s\S]*Fitted: the touchpad module, saved with this layout/);
  });

  it("shows the Go60's touchpads as built in, with nothing to switch", () => {
    const html = renderInWorkbench(<AddOnsSection label="" />, { bundle: profile(GO60_ADD_ONS) });
    expect(html).toContain("Built in");
    expect(html).not.toContain('role="switch"');
  });

  it("is gone where the firmware drives no place (the Glove80), whatever the layout fits", () => {
    expect(renderInWorkbench(<AddOnsSection label="" />, { bundle: profile(GLOVE80_ADD_ONS), state: { notes: { modules: ["cirque"] } } })).toBe("");
  });

  it("is gone on a keyboard without pointing", () => {
    expect(renderInWorkbench(<AddOnsSection label="" />, { bundle: { boardProfile: profile(GO60_ADD_ONS).boardProfile } })).toBe("");
  });

  it("shows nothing for a board without add-on places", () => {
    expect(renderInWorkbench(<AddOnsSection label="" />, {})).toBe("");
  });
});
