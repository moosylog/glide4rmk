// @vitest-environment happy-dom
// Layout properties → Firmware options: unsaved timings are marked, and leaving
// the tab or the window asks (Keep editing / Discard / Save timings).

import { describe, expect, it } from "vitest";
import { act } from "react";
import { glove80Board } from "../../session/mock/glove80";
import { mountWorkbench, type Mounted } from "../../test/mount";
import { MessageHost } from "../messages/MessageHost";
import { behaviorOf } from "../../workbench/wanted";
import { LayoutProperties } from "./LayoutProperties";
import { openProperties, usePropertiesTab } from "./store";

const body = (selector: string) => document.body.querySelector<HTMLElement>(selector);
const tabButton = (name: string) =>
  [...document.body.querySelectorAll<HTMLButtonElement>("nav button")].find((b) => b.textContent?.startsWith(name))!;

function Open() {
  return <span data-open={String(usePropertiesTab())} />;
}

async function setup() {
  const page = await mountWorkbench(
    <>
      <LayoutProperties />
      <MessageHost />
      <Open />
    </>,
    { board: glove80Board, mode: "live" },
  );
  await page.run(() => openProperties("options"));
  await page.until(() => body('input[type="number"]') !== null, "the timings shown");
  return page;
}

async function type(page: Mounted, value: string) {
  const input = body('input[type="number"]') as HTMLInputElement;
  await page.run(() => {
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
  });
}

const tab = (page: Mounted) => page.page.querySelector("[data-open]")!.getAttribute("data-open");

describe("leaving Firmware options with unsaved timings", () => {
  it("marks the tab and asks before leaving; Keep editing stays", async () => {
    const page = await setup();
    expect(tabButton("Firmware options").querySelector('[aria-label="Unsaved timings"]')).toBeNull();
    await type(page, "123");
    expect(tabButton("Firmware options").querySelector('[aria-label="Unsaved timings"]')).not.toBeNull();
    await page.click(tabButton("Details"));
    await page.until(() => page.shows("Leave with unsaved timings?") || document.body.textContent!.includes("Leave with unsaved timings?"), "the question");
    await page.click(page.button("Keep editing"));
    expect(tab(page)).toBe("options");
    expect((body('input[type="number"]') as HTMLInputElement).value).toBe("123");
  });

  it("Discard leaves and drops the draft", async () => {
    const page = await setup();
    await type(page, "123");
    await page.click(tabButton("Details"));
    await page.until(() => document.body.textContent!.includes("Leave with unsaved timings?"), "the question");
    await page.click(page.button("Discard"));
    await page.until(() => tab(page) === "details", "Details open");
    await page.click(tabButton("Firmware options"));
    await page.until(() => body('input[type="number"]') !== null, "the timings shown");
    expect((body('input[type="number"]') as HTMLInputElement).value).not.toBe("123");
  });

  it("Save timings writes them, then leaves", async () => {
    const page = await setup();
    await type(page, "123");
    await page.click(body('[aria-label="Close"]')!);
    await page.until(() => document.body.textContent!.includes("Leave with unsaved timings?"), "the question");
    await page.click(page.button("Save timings"));
    await page.until(() => tab(page) === "null", "the window closed");
    expect(behaviorOf(page.state())?.combo_timeout_ms).toBe(123);
  });

  it("leaves without asking when nothing is unsaved", async () => {
    const page = await setup();
    await page.click(tabButton("Details"));
    await page.until(() => tab(page) === "details", "Details open");
  });
});
