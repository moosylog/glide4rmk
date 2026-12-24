// @vitest-environment happy-dom
// Properties → This keyboard (ADR 0056, 0124): each part only where the keyboard
// has it; Bluetooth profiles from 1, forgotten only after asking; device
// settings at once in either mode, nothing drafted.

import { act } from "react";
import { describe, expect, it } from "vitest";
import { glove80Board } from "../../session/mock/glove80";
import { plain36Board } from "../../session/mock/plain36";
import { mountWorkbench } from "../../test/mount";
import { MessageHost } from "../shared/messages/MessageHost";
import { termFor } from "../shared/terms";
import { ThisKeyboardSection } from "./ThisKeyboardSection";

const t = (id: Parameters<typeof termFor>[0], values?: Parameters<typeof termFor>[2]) => termFor(id, "technical", values);
const cards = (page: HTMLElement) => [...page.querySelectorAll("[data-card]")].map((card) => card.getAttribute("data-card"));

async function open(page: HTMLElement, id: string) {
  const fold = page.querySelector<HTMLButtonElement>(`[data-fold="${id}"] > button`)!;
  await act(async () => fold.click());
}

describe("Properties → This keyboard", () => {
  it("numbers a Glove80's profiles from 1, switches one and turns on Follow the cable, with nothing drafted", async () => {
    const page = await mountWorkbench(<ThisKeyboardSection />, { board: glove80Board, mode: "draft" });
    await page.until(() => page.shows(t("device.followCable")), "the auto-switch row");
    expect(page.shows(`${t("ble.profile")} 4`)).toBe(true);
    expect(page.shows(`${t("ble.profile")} 0`)).toBe(false);
    await page.click(page.button(t("ble.switch"), 1));
    await page.until(() => page.state().reports.device.connection?.selected === 2, "the third profile selected");
    const follow = page.page.querySelector('input[type="checkbox"]')!;
    await page.click(follow);
    await page.until(() => (follow as HTMLInputElement).checked, "Follow the cable on");
    expect(await page.bench.session.device.autoSwitchTransport()).toBe(true);
    expect(page.state().history.past).toHaveLength(0);
  });

  it("asks before it forgets a computer", async () => {
    const page = await mountWorkbench(
      <>
        <ThisKeyboardSection />
        <MessageHost />
      </>,
      { board: glove80Board, mode: "live" },
    );
    await page.click(page.page.querySelector(`[aria-label="${t("ble.profile")} 2: ${t("ble.more")}"]`)!);
    const item = () => [...document.body.querySelectorAll<HTMLElement>('[role="menuitem"]')].find((one) => one.textContent === t("ble.forget"));
    await page.click(item()!);
    await page.until(() => (document.body.textContent ?? "").includes(t("ble.askForget", { slot: 2 })), "the question");
  });

  it("shows the battery of each part, and folds the rest", async () => {
    const page = await mountWorkbench(<ThisKeyboardSection />, { board: glove80Board, mode: "live" });
    await page.until(() => page.shows(t("battery.other")), "the other part");
    expect(cards(page.page)).toEqual(expect.arrayContaining(["battery", "bluetooth"]));
    expect(page.shows(t("device.vidPid"))).toBe(false);
    await open(page.page, "about");
    expect(page.shows(t("device.vidPid"))).toBe(true);
    await open(page.page, "advanced");
    await page.until(() => page.shows(t("device.splitLatency")), "split link speed");
    expect(page.page.querySelector("[data-lighting-report]")?.textContent).toMatch(/^GLIDE4RMK lighting: board Glove80 \(glove80\);.*scene cells \d+ stored of 160/);
    expect(page.page.textContent).not.toContain("localStorage");
  });

  it("leaves out what a plain board has not: Bluetooth, split, lights and firmware channel", async () => {
    const page = await mountWorkbench(<ThisKeyboardSection />, { board: plain36Board, mode: "live" });
    await open(page.page, "advanced");
    await page.wait(50);
    expect(cards(page.page)).not.toContain("bluetooth");
    expect(cards(page.page)).not.toContain("firmware");
    expect(cards(page.page)).not.toContain("lighting-output");
    for (const hidden of [t("device.followCable"), t("device.splitLatency"), t("battery.other"), t("device.lightingReport")]) expect(page.shows(hidden)).toBe(false);
  });
});
