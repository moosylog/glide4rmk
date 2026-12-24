// @vitest-environment happy-dom
// Properties → Test keys: the tester takes the keys typed while it runs, Esc
// included, and what the keyboard is doing now is folded under it.

import { describe, expect, it } from "vitest";
import { plain36Board } from "../../session/mock/plain36";
import { mountWorkbench } from "../../test/mount";
import { termFor } from "../shared/terms";
import { TestKeysSection } from "./TestKeysSection";

const press = () => {
  const event = new KeyboardEvent("keydown", { key: "Escape", cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
};

describe("Properties → Test keys", () => {
  it("swallows keys only while testing", async () => {
    const page = await mountWorkbench(<TestKeysSection />, { board: plain36Board, mode: "live" });
    expect(page.page.querySelector('[data-testid="key-tester"]')).not.toBeNull();
    expect(page.shows(termFor("live.layers", "technical"))).toBe(false);
    expect(press()).toBe(false);
    await page.click(page.button(termFor("device.testMatrix", "technical")));
    expect(press()).toBe(true);
    await page.click(page.button(termFor("device.stopTest", "technical")));
    expect(press()).toBe(false);
  });
});
