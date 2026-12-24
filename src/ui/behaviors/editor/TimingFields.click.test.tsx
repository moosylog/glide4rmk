// @vitest-environment happy-dom
// The tap timing fields explain themselves: a line under every field, and the
// decision mode as buttons, in both voices, in a profile's editor and a tap
// pattern's. The plain voice explains the chosen mode, RMK's lists them all.

import { describe, expect, it } from "vitest";
import type { Morse, MorseProfileEntry } from "../../../model/action-types";
import { emptyMorse, emptyMorseProfile } from "../../../model/slots";
import { glove80Board } from "../../../session/mock/glove80";
import { isDisabled, mountWorkbench, type Mounted } from "../../../test/mount";
import { VOICES, speak } from "../../../test/voices";
import { TERMS, termFor, type TermId } from "../../shared/terms";
import { MorseEditor } from "./MorseEditor";
import { ProfileEditor } from "./ProfileEditor";

const fast: MorseProfileEntry = { index: 2, name: "Fast", profile: { ...emptyMorseProfile(), hold_timeout_ms: 180 } };
const profileEditor = (): Promise<Mounted> =>
  mountWorkbench(<ProfileEditor focus={2} onClose={() => {}} />, { board: { ...glove80Board, seedMorseProfiles: [fast] }, mode: "draft" });
const morseEditor = (): Promise<Mounted> =>
  mountWorkbench(<MorseEditor focus={0} onClose={() => {}} />, { board: { ...glove80Board, seedMorse: [{ ...emptyMorse(), actions: [] } as Morse] }, mode: "draft" });

const HELP = Object.keys(TERMS).filter((id) => id.startsWith("timing.help.") || id.startsWith("timing.mode.")) as TermId[];
const MODE_LINES = HELP.filter((id) => id.startsWith("timing.mode."));
const shown = (voice: (typeof VOICES)[number]) => HELP.filter((id) => voice === "technical" || !MODE_LINES.includes(id) || id === "timing.mode.default");
const button = (page: Mounted, label: string) => [...page.page.querySelectorAll<HTMLButtonElement>("button")].find((one) => one.textContent === label)!;

describe("the tap timing fields' help lines", () => {
  for (const voice of VOICES) {
    it(`show a line for every field and every mode in a profile (${voice})`, async () => {
      speak(voice);
      const page = await profileEditor();
      for (const id of shown(voice)) expect(page.page.textContent, id).toContain(termFor(id, voice));
      for (const id of HELP.filter((one) => !shown(voice).includes(one))) expect(page.page.textContent, id).not.toContain(termFor(id, voice));
    });

    it(`show them in a tap pattern's editor too (${voice})`, async () => {
      speak(voice);
      const page = await morseEditor();
      for (const id of shown(voice)) expect(page.page.textContent, id).toContain(termFor(id, voice));
      for (const id of HELP.filter((one) => !shown(voice).includes(one))) expect(page.page.textContent, id).not.toContain(termFor(id, voice));
    });
  }

  it("make the decision mode buttons that set it, Default clears it", async () => {
    speak("friendly");
    const page = await profileEditor();
    const pressed = (label: string) => button(page, label).getAttribute("aria-pressed");
    await page.click(button(page, "Hold on other press"));
    expect(pressed("Hold on other press")).toBe("true");
    expect(page.page.textContent).toContain(termFor("timing.mode.HoldOnOtherPress", "friendly"));
    expect(page.page.textContent).not.toContain(termFor("timing.mode.default", "friendly"));
    await page.click(button(page, "Default"));
    expect(pressed("Default")).toBe("true");
    expect(pressed("Hold on other press")).toBe("false");
  });

  it("fold everything but the mode and the hold time until one of them is set", async () => {
    const closed = await profileEditor();
    const folded = closed.page.querySelector<HTMLDetailsElement>("details")!;
    expect(folded.open).toBe(false);
    expect(folded.textContent).not.toContain(termFor("timing.hold", "technical"));
    await closed.click(folded.querySelector("summary")!);
    expect(folded.open).toBe(true);

    const set: MorseProfileEntry = { index: 2, name: "Idle", profile: { ...emptyMorseProfile(), prior_idle_time_ms: 120 } };
    const page = await mountWorkbench(<ProfileEditor focus={2} onClose={() => {}} />, { board: { ...glove80Board, seedMorseProfiles: [set] }, mode: "draft" });
    expect(page.page.querySelector<HTMLDetailsElement>("details")!.open).toBe(true);
  });

  it("say what a number may be, and block Apply with a reason when it is not", async () => {
    const page = await profileEditor();
    expect(page.page.textContent).toContain(`${termFor("timing.allowed", "technical")} 0–5000 ms.`);
    const apply = () => page.button(/^(Apply|Add) to /);
    const hold = page.page.querySelector<HTMLInputElement>("input[type=number]")!;
    const type = (text: string) =>
      page.run(() => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(hold, text);
        hold.dispatchEvent(new Event("input", { bubbles: true }));
      });
    await type("6000");
    expect(page.page.querySelector("[role=alert]")!.textContent).toBe("Apply is blocked until this is 0–5000 ms (now 6000 ms)");
    expect(isDisabled(apply())).toBe(true);
    await type("1.5");
    expect(page.page.querySelector("[role=alert]")!.textContent).toContain("whole number");
    await type("250");
    expect(page.page.querySelector("[role=alert]")).toBeNull();
    expect(isDisabled(apply())).toBe(false);
  });
});
