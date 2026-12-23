// @vitest-environment happy-dom
// The fork editor, made as GLIDE's Modifier Swap: cards for what it does in one
// line, the key it changes, what that sends normally and with the modifiers
// held; wide buttons pick the modifiers, pills say used up or passed on.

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

const card = (page: Mounted, id: string) => page.page.querySelector<HTMLElement>(`[data-card-id="${id}"]`)!;
const openCard = (page: Mounted, id: string) => page.click(card(page, id).querySelector<HTMLElement>("button:not([data-grip])")!);
const mods = (page: Mounted) => [...page.page.querySelectorAll<HTMLElement>('[data-testid="fork-modifiers"] button')];
const mod = (page: Mounted, word: string) => mods(page).find((one) => one.textContent === word)!;
const on = (page: Mounted) => mods(page).filter((one) => one.getAttribute("aria-pressed") === "true").map((one) => one.textContent);

describe("the fork editor", () => {
  for (const voice of VOICES) {
    it(`has a card per part, opening on what it sends with Shift on (${voice})`, async () => {
      speak(voice);
      const page = await open();
      expect(card(page, "summary").textContent).toMatch(voice === "friendly" ? /Modifier Swap.*Normally \., with Shift.*(On no key yet|Used on \d+ keys?)/ : /Fork.*Negative \..*Shift.*(Trigger on)/);
      expect(card(page, "trigger").textContent).toContain(voice === "friendly" ? "Which key" : "Trigger");
      expect(card(page, "positive_output").textContent).toContain(voice === "friendly" ? "With Shift held" : "Positive output, Shift matched");
      expect(card(page, "positive_output").textContent).toContain(voice === "friendly" ? "Shift · used up" : "Shift · none kept");
      expect(on(page)).toEqual(["Shift"]);
    });
  }

  it("opens the picker on what it sends, then on the key, from the cards", async () => {
    const page = await open();
    expect(page.page.querySelector('[data-tile^="char:"][aria-pressed="true"]')).not.toBeNull();
    await openCard(page, "trigger");
    expect(page.page.querySelector('[data-tile="char:."]')?.getAttribute("aria-pressed")).toBe("true");
  });

  it("turns a modifier on for either side, and Apply is one change", async () => {
    const page = await open();
    await page.click(mod(page, "Ctrl"));
    expect(on(page)).toContain("Ctrl");
    await page.click(page.button(/^(Apply|Add) to /));
    await page.until(() => page.state().want.forks[0].match_any.modifiers.left_ctrl === true, "the fork applied");
    expect(page.state().want.forks[0].match_any.modifiers.right_ctrl).toBe(true);
  });

  it("shows the sides apart when only one is set", async () => {
    const page = await open({ ...fork, match_any: { ...fork.match_any, modifiers: { ...noModifiers(), right_alt: true } } });
    expect(on(page)).toEqual(["Right Alt"]);
    await page.click(mod(page, "Left Alt"));
    expect(on(page)).toEqual(["Left Alt", "Right Alt"]);
  });

  it("keeps the description, from the card of the whole fork", async () => {
    const page = await open();
    await openCard(page, "summary");
    const field = page.page.querySelector<HTMLInputElement>('input[aria-label="Description"]')!;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(field, "Colon on Shift");
    field.dispatchEvent(new Event("input", { bubbles: true }));
    await page.click(page.button(/^(Apply|Add) to /));
    await page.until(() => page.state().notes.labels.forks?.[0]?.description === "Colon on Shift", "the description kept");
  });

  it("says used up or passed on as one pill per held modifier", async () => {
    speak("friendly");
    const page = await open();
    const used = [...page.page.querySelectorAll<HTMLElement>('[aria-label="What happens to the held key"] button')];
    expect(used.map((one) => one.textContent)).toEqual(["Shift: used up"]);
    await page.click(used[0]);
    expect(page.page.textContent).toContain("Shift: passed on");
    await page.click(page.button(/^(Apply|Add) to /));
    await page.until(() => page.state().want.forks[0].kept_modifiers.left_shift === true, "the fork applied");
  });
});

describe("a fork's key or output that is a whole key", () => {
  const tapPattern = { ...emptyMorse(), actions: [[2, { Key: { Hid: "A" } }]] } as Morse;
  const openWith = (seed: Fork) =>
    mountWorkbench(<ForkEditor focus={0} onClose={() => {}} />, { board: { ...glove80Board, seedForks: [seed], seedMorse: [tapPattern, tapPattern] }, mode: "draft" });

  it("shows a tap pattern bordered among your behaviors, and picking another sets it", async () => {
    const page = await openWith({ ...fork, trigger: { Morse: 0 } });
    await openCard(page, "trigger");
    expect(page.page.querySelector('[data-tile="morse:0"]')?.getAttribute("aria-pressed")).toBe("true");
    await page.click(page.page.querySelector<HTMLElement>('[data-tile="morse:1"]')!);
    await page.click(page.button(/^(Apply|Add) to /));
    await page.until(() => JSON.stringify(page.state().want.forks[0].trigger) === JSON.stringify({ Morse: 1 }), "the fork applied");
  });

  it("offers Same as layer below for what it sends otherwise", async () => {
    const page = await open();
    await openCard(page, "negative_output");
    await page.click(page.page.querySelector<HTMLElement>('[data-tile="transparent"]')!);
    expect(page.page.querySelector('[data-tile="transparent"]')?.getAttribute("aria-pressed")).toBe("true");
  });

  it("says what a binding it has no tile for is, before a pick replaces it", async () => {
    const page = await openWith({ ...fork, positive_output: { TapHold: [{ Key: { Hid: "A" } }, { LayerOn: 1 }, 0] } as Fork["positive_output"] });
    expect(page.shows(/A pick replaces it|Pick something to replace it/)).toBe(true);
  });
});

describe("your behaviors in the fork picker", () => {
  it("lists your macros and tap patterns, and a macro is picked as one action", async () => {
    const page = await mountWorkbench(<ForkEditor focus={0} onClose={() => {}} />, { fixture: "tailorkey", mode: "draft" });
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

  it("starts a new one on Shift, and picking the key fills in Normally", async () => {
    const page = await mountWorkbench(<ForkEditor focus="new" onClose={() => {}} />, { board: glove80Board, mode: "draft" });
    expect(card(page, "summary").textContent).not.toMatch(/Used on \d/);
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Search keys");
    await page.click(page.page.querySelector<HTMLElement>('[data-tile="char:."]')!);
    expect(card(page, "negative_output").textContent).toContain(".");
    expect(card(page, "negative_output").textContent).not.toContain("nothing yet");
    await openCard(page, "positive_output");
    expect(on(page)).toEqual(["Shift"]);
    expect(mods(page).map((one) => one.textContent).slice(0, 3)).toEqual(["Shift", "Ctrl", "Alt"]);
    expect(page.page.querySelector('[data-testid="behavior-value"]')?.textContent).toBe("nothing yet");
  });
});
