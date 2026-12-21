// @vitest-environment happy-dom
// The fork editor says what the fork does as one sentence, as GLIDE's mod-morph
// builder: "When you press [key] with [Shift] held, it sends [this], otherwise
// [that]". Each key opens the picker on its value; the modifiers are chips.

import { describe, expect, it } from "vitest";
import type { Action, Fork, Morse } from "../../../model/action-types";
import { emptyFork, emptyMorse, noModifiers } from "../../../model/slots";
import { glove80Board } from "../../../session/mock/glove80";
import { mountWorkbench, type Mounted } from "../../../test/mount";
import { VOICES, speak } from "../../../test/voices";
import { ForkEditor } from "./ForkEditor";

const key = (hid: string) => ({ Single: { Key: { Hid: hid } } }) as Fork["trigger"];
// Dot, with Shift held: colon; otherwise dot.
const fork: Fork = {
  ...emptyFork(),
  trigger: key("Dot"),
  positive_output: { Single: { KeyWithModifier: ["Semicolon", { ...noModifiers(), left_shift: true }] } as Action },
  negative_output: key("Dot"),
  match_any: { ...emptyFork().match_any, modifiers: { ...noModifiers(), left_shift: true, right_shift: true } },
};

const open = (seed: Fork = fork): Promise<Mounted> =>
  mountWorkbench(<ForkEditor focus={0} onClose={() => {}} />, { board: { ...glove80Board, seedForks: [seed] }, mode: "draft" });

const sentence = (page: Mounted) => page.page.querySelector<HTMLElement>('[data-testid="fork-sentence"]')!;
const chip = (page: Mounted, word: string) => [...sentence(page).querySelectorAll<HTMLElement>('[role="group"] button')].find((one) => one.textContent === word)!;

describe("the fork editor", () => {
  for (const voice of VOICES) {
    it(`says the fork as a sentence, with Shift on (${voice})`, async () => {
      speak(voice);
      const page = await open();
      expect(sentence(page).textContent).toMatch(voice === "friendly" ? /When you press.*with.*held,.*it sends.*otherwise/ : /When the trigger.*is pressed with.*matched,.*it sends.*otherwise/);
      expect(chip(page, "Shift").getAttribute("aria-pressed")).toBe("true");
      expect(chip(page, "Ctrl").getAttribute("aria-pressed")).toBe("false");
    });
  }

  it("says what a fork is, and whether the held modifier is used up or passed on (GLIDE's mod-morph words)", async () => {
    speak("friendly");
    const page = await open();
    expect(page.page.textContent).toContain("A conditional key sends one thing normally");
    expect(page.page.textContent).toContain("used up");
    const passed = await open({ ...fork, kept_modifiers: { ...noModifiers(), left_shift: true } });
    expect(passed.page.textContent).toContain("passed on");
    speak("technical");
    expect((await open()).page.textContent).toContain("A fork sends its positive output");
  });

  it("opens the picker on the key, then on what it sends, from the sentence", async () => {
    const page = await open();
    expect(page.page.querySelector('[data-tile="char:."]')?.getAttribute("aria-pressed")).toBe("true");
    await page.click(sentence(page).querySelectorAll<HTMLElement>("button[aria-pressed]")[5]);
    expect(page.page.querySelector('[data-tile^="char:"][aria-pressed="true"]')).not.toBeNull();
  });

  it("turns a modifier on for either side, and Apply is one change", async () => {
    const page = await open();
    await page.click(chip(page, "Ctrl"));
    expect(chip(page, "Ctrl").getAttribute("aria-pressed")).toBe("true");
    await page.click(page.button(/^(Apply|Add) to /));
    await page.until(() => page.state().want.forks[0].match_any.modifiers.left_ctrl === true, "the fork applied");
    expect(page.state().want.forks[0].match_any.modifiers.right_ctrl).toBe(true);
  });

  it("goes round off, either side, left, right as a chip is clicked", async () => {
    const page = await open();
    await page.click(chip(page, "Shift"));
    expect(chip(page, "Left Shift").getAttribute("aria-pressed")).toBe("true");
    await page.click(chip(page, "Left Shift"));
    await page.click(chip(page, "Right Shift"));
    expect(chip(page, "Shift").getAttribute("aria-pressed")).toBe("false");
  });

  it("opens on one line, what it is for and how many keys use it, and the card says With Shift held", async () => {
    speak("friendly");
    const page = await open();
    const summary = page.page.querySelector<HTMLElement>('[data-testid="fork-summary"]')!;
    expect(summary.textContent).toContain("Normally .");
    expect(summary.textContent).toMatch(/with Shift/);
    expect(summary.textContent).toMatch(/On no key yet|Used on \d+ keys?/);
    expect(page.page.querySelector('[data-card-id="positive_output"]')?.textContent).toContain("With Shift held");
    const field = summary.querySelector<HTMLInputElement>("input")!;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(field, "Colon on Shift");
    field.dispatchEvent(new Event("input", { bubbles: true }));
    await page.click(page.button(/^(Apply|Add) to /));
    await page.until(() => page.state().notes.labels.forks?.[0]?.description === "Colon on Shift", "the description kept");
  });

  it("says used up or passed on as one chip per held modifier", async () => {
    speak("friendly");
    const page = await open();
    const used = [...page.page.querySelectorAll<HTMLElement>('[aria-label="What happens to the held key"] button')];
    expect(used.map((one) => one.textContent)).toEqual(["Shift · used up"]);
    await page.click(used[0]);
    expect(page.page.textContent).toContain("Shift · passed on");
    await page.click(page.button(/^(Apply|Add) to /));
    await page.until(() => page.state().want.forks[0].kept_modifiers.left_shift === true, "the fork applied");
  });

  it("names one side when only one is set", async () => {
    const page = await open({ ...fork, match_any: { ...fork.match_any, modifiers: { ...noModifiers(), right_alt: true } } });
    expect(chip(page, "Right Alt").getAttribute("aria-pressed")).toBe("true");
  });
});

describe("a fork's key or output that is a whole key", () => {
  const tapPattern = { ...emptyMorse(), actions: [[2, { Key: { Hid: "A" } }]] } as Morse;
  const openWith = (seed: Fork) =>
    mountWorkbench(<ForkEditor focus={0} onClose={() => {}} />, { board: { ...glove80Board, seedForks: [seed], seedMorse: [tapPattern, tapPattern] }, mode: "draft" });

  it("shows a tap pattern bordered among your behaviors, and picking another sets it", async () => {
    const page = await openWith({ ...fork, trigger: { Morse: 0 } });
    expect(page.page.querySelector('[data-tile="morse:0"]')?.getAttribute("aria-pressed")).toBe("true");
    await page.click(page.page.querySelector<HTMLElement>('[data-tile="morse:1"]')!);
    await page.click(page.button(/^(Apply|Add) to /));
    await page.until(() => JSON.stringify(page.state().want.forks[0].trigger) === JSON.stringify({ Morse: 1 }), "the fork applied");
  });

  it("offers Same as layer below for what it sends otherwise", async () => {
    const page = await open();
    await page.click(sentence(page).querySelectorAll<HTMLElement>("button[aria-pressed]")[6]);
    await page.click(page.page.querySelector<HTMLElement>('[data-tile="transparent"]')!);
    expect(page.page.querySelector('[data-tile="transparent"]')?.getAttribute("aria-pressed")).toBe("true");
  });

  it("says what a binding it has no tile for is, before a pick replaces it", async () => {
    const page = await openWith({ ...fork, positive_output: { TapHold: [{ Key: { Hid: "A" } }, { LayerOn: 1 }, 0] } as Fork["positive_output"] });
    await page.click(sentence(page).querySelectorAll<HTMLElement>("button[aria-pressed]")[5]);
    expect(page.shows(/A pick replaces it|Pick something to replace it/)).toBe(true);
  });
});

describe("your behaviors in the fork picker", () => {
  it("lists your macros and tap patterns, and a macro is picked as one action", async () => {
    const page = await mountWorkbench(<ForkEditor focus={0} onClose={() => {}} />, { fixture: "tailorkey", mode: "draft" });
    await page.click(sentence(page).querySelectorAll<HTMLElement>("button[aria-pressed]")[5]);
    expect(page.page.querySelector('[data-tile^="morse:"]')).not.toBeNull();
    await page.click(page.page.querySelector<HTMLElement>('[data-tile="macro:1"]')!);
    expect(page.page.querySelector('[data-tile="macro:1"]')?.getAttribute("aria-pressed")).toBe("true");
    await page.click(page.button(/^(Apply|Add) to /));
    await page.until(() => JSON.stringify(page.state().want.forks[0].positive_output) === JSON.stringify({ Single: { TriggerMacro: 1 } }), "the fork applied");
  });
});

describe("swapping a fork's outputs", () => {
  it("by dragging one output's card onto the other; its key has no grip", async () => {
    const page = await open();
    expect(page.page.querySelector('[data-grip="trigger"]')).toBeNull();
    await page.drag(page.page.querySelector('[data-grip="negative_output"]')!, page.page.querySelector('[data-card-id="positive_output"]')!);
    await page.click(page.button(/^(Apply|Add) to /));
    await page.until(() => JSON.stringify(page.state().want.forks[0].positive_output) === JSON.stringify(fork.negative_output), "the swap applied");
    expect(page.state().want.forks[0].negative_output).toEqual(fork.positive_output);
  });
});
