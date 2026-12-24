// @vitest-environment happy-dom
// A profile's keys that can make it a hold are under More settings in its
// editor (GLIDE's Tap or Hold): a click toggles a key on the board, one click picks the
// other hand, and Apply sends them with the timing as one operation, one Undo
// step, through the draft in Draft and Send's path in Live. A firmware that
// keeps no such keys says so.

import { describe, expect, it } from "vitest";
import type { KeyAction, MorseProfileEntry } from "../../../model/action-types";
import { emptyMorseProfile } from "../../../model/slots";
import { glove80Board } from "../../../session/mock/glove80";
import type { BoardSpec } from "../../../session/mock/board";
import { mountWorkbench, type Mounted } from "../../../test/mount";
import { VOICES, speak } from "../../../test/voices";
import { termFor } from "../../shared/terms";
import { ProfileEditor } from "./ProfileEditor";
import { holdTriggerPositionsOf } from "../../../workbench/wanted";

const fast: MorseProfileEntry = { index: 2, name: "Fast", profile: { ...emptyMorseProfile(), hold_timeout_ms: 180 } };
const board: BoardSpec = { ...glove80Board, seedMorseProfiles: [fast], seedHoldTriggerPositions: [] };

const open = (mode: "draft" | "live" = "draft", spec: BoardSpec = board): Promise<Mounted> =>
  mountWorkbench(<ProfileEditor focus={2} onClose={() => {}} />, { board: spec, mode });
const more = (page: Mounted) => page.page.querySelector<HTMLDetailsElement>("details")!;
/** Opens More settings, where the keys are; a profile with keys set has it open. */
const openMore = async (page: Mounted) => {
  if (!more(page).open) await page.click(more(page).querySelector<HTMLElement>("summary")!);
};
const summary = (page: Mounted) => page.page.querySelector('[data-testid="hold-keys-summary"]')?.textContent;
const sent = async (page: Mounted) => (await page.bench.session.behavior.holdTriggerPositions()).positions;

describe("a profile's keys that can make it a hold", () => {
  for (const voice of VOICES) {
    it(`are a board under More settings that toggles a key with a click (${voice})`, async () => {
      speak(voice);
      const page = await open();
      expect(more(page).textContent).toMatch(voice === "friendly" ? /Which keys can make it a holdClick keys.*None selected: every key/ : /Hold-trigger keysClick keys.*None listed: any key triggers a hold/);
      await openMore(page);
      await page.click(page.canvasKey(3, 12));
      await page.click(page.canvasKey(3, 11));
      expect(summary(page)).toBe(voice === "friendly" ? "Only 2 keys" : "2 keys listed");
      await page.click(page.canvasKey(3, 11));
      expect(summary(page)).toBe(voice === "friendly" ? "Only 1 key" : "1 key listed");
    });
  }

  for (const voice of VOICES) {
    it(`say on how many keys the profile is used (${voice})`, async () => {
      speak(voice);
      const home = { TapHold: [{ Key: { Hid: "A" } }, { Modifier: { left_shift: true } }, 2] } as unknown as KeyAction;
      const layers = structuredClone(glove80Board.defaultLayers);
      layers[0][3 * 14 + 1] = home;
      const none = await open("draft");
      expect(none.shows(voice === "friendly" ? "On no key yet" : "On no key")).toBe(true);
      await none.unmount();
      speak(voice);
      const one = await open("draft", { ...board, defaultLayers: layers });
      expect(one.shows(voice === "friendly" ? "Used on 1 key" : "On 1 key")).toBe(true);
    });
  }

  it("are applied with the timing as one Undo step, in the draft until Send", async () => {
    const page = await open("draft");
    await openMore(page);
    await page.click(page.canvasKey(3, 12));
    const undo = page.state().history.past.length;
    await page.click(page.button(/^(Apply|Add) to /));
    await page.until(() => holdTriggerPositionsOf(page.state()).length === 1, "applied");
    expect(holdTriggerPositionsOf(page.state())).toEqual([{ profile: 2, row: 3, col: 12 }]);
    expect(page.state().history.past.length).toBe(undo + 1);
    expect(await sent(page)).toEqual([]);
  });

  it("reach the keyboard at once in Live, through Send's path", async () => {
    const page = await open("live");
    await openMore(page);
    await page.click(page.canvasKey(3, 12));
    await page.click(page.button(/^(Apply|Add) to /));
    await page.until(() => holdTriggerPositionsOf(page.state()).length === 1, "applied");
    await page.wait(50);
    expect(await sent(page)).toEqual([{ profile: 2, row: 3, col: 12 }]);
  });

  it("pick the other hand's letters and thumbs in one click when the profile's keys are all on one hand", async () => {
    const home = { TapHold: [{ Key: { Hid: "A" } }, { Modifier: { left_shift: true } }, 2] } as unknown as KeyAction;
    const layers = structuredClone(glove80Board.defaultLayers);
    layers[0][3 * 14 + 1] = home;
    const page = await open("draft", { ...board, defaultLayers: layers, holdTriggerPositionCapacity: 32 });
    await openMore(page);
    expect(page.page.querySelector('[data-testid="hold-keys-left"]')).toBeNull();
    await page.click(page.page.querySelector<HTMLElement>('[data-testid="hold-keys-right"]')!);
    expect(summary(page)).toMatch(/24 keys/);
    expect(page.page.querySelector('[data-testid="hold-keys-right"]')?.getAttribute("aria-pressed")).toBe("true");
  });

  it("do not fit the other hand on the standard firmware, and say so on the button", async () => {
    const home = { TapHold: [{ Key: { Hid: "A" } }, { Modifier: { left_shift: true } }, 2] } as unknown as KeyAction;
    const layers = structuredClone(glove80Board.defaultLayers);
    layers[0][3 * 14 + 1] = home;
    const page = await open("draft", { ...board, defaultLayers: layers });
    await openMore(page);
    const pick = page.page.querySelector<HTMLButtonElement>('[data-testid="hold-keys-right"]')!;
    expect(pick.disabled || pick.getAttribute("aria-disabled") === "true").toBe(true);
    expect(pick.outerHTML + pick.parentElement!.outerHTML).toMatch(/24 keys do not fit/);
    expect(page.page.querySelector('[data-testid="hold-keys-no-room"]')?.textContent).toContain("24 keys do not fit");
  });

  it("leave a new name to the app and keep the description", async () => {
    const page = await mountWorkbench(<ProfileEditor focus="new" onClose={() => {}} />, { board, mode: "draft" });
    await page.click(page.button(/^Add to /));
    await page.until(() => (page.state().want.morseProfiles?.filter(Boolean).length ?? 0) === 2, "added");
    expect(page.state().want.morseProfiles?.[0]?.name).toMatch(/^(Tap timing|Profile) 0$/);
  });

  it("say so on a firmware that keeps none", async () => {
    const page = await open("draft", { ...board, holdTriggerPositionCapacity: undefined });
    expect(more(page).textContent).toContain(termFor("holdKeys.unsupported", "technical"));
    await openMore(page);
    expect(page.page.querySelector('[data-testid="hold-keys"]')).toBeNull();
  });
});
