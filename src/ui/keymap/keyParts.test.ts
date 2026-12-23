import { describe, expect, it } from "vitest";
import type { Fork, KeyAction, Morse, StateBits } from "../../model/action-types";
import { noLabels } from "../../model/behavior-labels";
import { elementsToPattern } from "../../model/morse";
import { keyParts, patternCaption, whatLine, type PartsContext } from "./keyParts";

const mods = { left_ctrl: false, left_shift: false, left_alt: false, left_gui: false, right_ctrl: false, right_shift: false, right_alt: false, right_gui: false };
const bits = (over: { modifiers?: Partial<StateBits["modifiers"]>; caps?: boolean; click?: boolean } = {}): StateBits => ({
  modifiers: { ...mods, ...over.modifiers },
  leds: { num_lock: false, caps_lock: over.caps ?? false, scroll_lock: false, compose: false, kana: false },
  mouse: { button1: over.click ?? false, button2: false, button3: false, button4: false, button5: false, button6: false, button7: false, button8: false },
});
const key = (hid: string) => ({ Single: { Key: { Hid: hid } } }) as unknown as KeyAction;
const fork = (trigger: KeyAction, output: KeyAction, match: StateBits, unless = bits()) => ({ trigger, negative_output: trigger, positive_output: output, match_any: match, match_none: unless, kept_modifiers: mods, bindable: true, layers: 0xffffffff }) as unknown as Fork;

const context = (over: Partial<PartsContext> = {}): PartsContext => ({ os: "win", names: ["Base", "Meeting"], labels: noLabels(), morse: [], morseProfiles: [], forks: [], bleProfiles: 4, userActions: [{ id: 11, label: "Bluetooth · clear all profiles" }], ...over });

describe("what a key does, in GLIDE's words", () => {
  it("captions a plain key and words a layer key", () => {
    expect(keyParts(key("A"), context()).parts).toEqual([{ caption: "when tapped", word: "", value: "A" }]);
    expect(whatLine(keyParts({ Single: { LayerToggle: 1 } } as KeyAction, context()))).toBe("toggle layer Meeting");
  });

  it("names a tap-hold on default timing by what it holds", () => {
    const parts = keyParts({ TapHold: [{ Key: { Hid: "A" } }, { LayerOn: 1 }, 255] } as unknown as KeyAction, context());
    expect(parts.parts.map((p) => p.caption)).toEqual(["when held", "when tapped"]);
  });

  it("words a fork as GLIDE's mod-morph, with what RMK can also test", () => {
    const trigger = key("Comma");
    const shift = fork(trigger, key("Semicolon"), bits({ modifiers: { left_shift: true, right_shift: true } }), bits({ modifiers: { left_ctrl: true } }));
    const caps = fork(trigger, key("Dot"), bits({ caps: true, click: true }));
    const parts = keyParts(trigger, context({ forks: [shift, caps] }));
    expect(parts.title).toBe("Modifier Swap 0");
    expect(parts.parts.map((p) => p.caption)).toEqual(["normally", "with Shift held, unless Ctrl is held", "with left click held or Caps Lock on"]);
  });

  it("spells a tap pattern's steps", () => {
    const steps = [["tap"], ["tap", "tap"], ["hold"], ["tap", "hold"], ["tap", "tap", "hold"]] as const;
    expect(steps.map((elements) => patternCaption(elementsToPattern([...elements])))).toEqual(["1 tap", "2 taps", "hold", "tap then hold", "2 taps then hold"]);
    const entry = { profile: {}, actions: [[elementsToPattern(["tap", "tap"]), { Key: { Hid: "B" } }], [elementsToPattern(["tap"]), { Key: { Hid: "A" } }]] } as unknown as Morse;
    expect(keyParts({ Morse: 0 }, context({ morse: [entry] })).parts.map((p) => p.caption)).toEqual(["1 tap", "2 taps"]);
  });

  it("calls the Bluetooth keys by their group and name", () => {
    const user = (id: number) => whatLine(keyParts({ Single: { User: id } }, context()));
    expect([user(1), user(4), user(11), user(20)]).toEqual(["Bluetooth profile 1", "Bluetooth next profile", "Bluetooth clear all profiles", "U20"]);
  });
});
