// @vitest-environment happy-dom
// Custom RGB from RGB Studio is marked experimental wherever a person meets it
// (docs/specs/ui/rgb-studio.md): the tab, the top of the section and the
// Custom effect under Lights.

import { describe, expect, it } from "vitest";
import { glove80Board } from "../../session/mock/glove80";
import { mountWorkbench } from "../../test/mount";
import { speak, VOICES } from "../../test/voices";
import { termFor } from "../shared/terms";
import { LayoutProperties } from "./LayoutProperties";
import { LightsEffects } from "../../test/lights";
import { closeProperties, openProperties, usePropertiesTab } from "./store";

function PropertiesWhenOpen() {
  return usePropertiesTab() ? <LayoutProperties /> : null;
}

describe("RGB Studio is experimental", () => {
  for (const voice of VOICES) {
    it(`says so on its tab, at the top and on the Custom effect (${voice})`, async () => {
      speak(voice);
      const page = await mountWorkbench(
        <>
          <PropertiesWhenOpen />
          <LightsEffects />
        </>,
        { board: glove80Board, mode: "draft" });
      await page.run(() => openProperties("studio"));
      const tab = () => [...page.page.querySelectorAll("nav button")].find((button) => button.textContent!.startsWith("RGB Studio"))!;
      await page.until(() => page.page.textContent!.includes(termFor("studio.expect", voice)), "what to expect");
      expect(tab().textContent).toContain(termFor("studio.experimental", voice));
      expect(page.page.querySelector("h4")!.textContent).toContain(termFor("studio.experimental", voice));

      await page.run(() => closeProperties());
      const card = () => [...page.page.querySelectorAll("button[aria-pressed]")].find((button) => button.textContent!.startsWith("Custom"));
      await page.until(() => card() !== undefined, "the Custom card");
      expect(card()!.textContent).toContain(termFor("studio.experimental", voice));
      expect(page.page.textContent).not.toContain(termFor("studio.expect", voice));
    });
  }
});
