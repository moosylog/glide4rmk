// @vitest-environment happy-dom
// A key read from standard RMK that this app does not know: the key editor says
// so and that it stays, and never shows it as the layer key its bytes read as.

import { describe, expect, it } from "vitest";
import { standard42Board } from "../../session/mock/standard42";
import { mountWorkbench } from "../../test/mount";
import { speak, VOICES } from "../../test/voices";
import { lightView } from "../lighting/lightView";
import { getWording, termFor } from "../shared/terms";
import { KeyEditor } from "./KeyEditor";

describe.each(VOICES)("an unknown key in the %s voice", (voice) => {
  it("is named as one, on each tab", async () => {
    speak(voice);
    const say = (id: Parameters<typeof termFor>[0]) => termFor(id, getWording());
    const page = await mountWorkbench(<KeyEditor />, { board: standard42Board, mode: "draft" });
    await page.dispatch({ type: "show", layer: 1 });
    await page.dispatch({ type: "select", selection: { type: "key", row: 1, col: 0 } });
    expect(page.shows(say("keys.unknown"))).toBe(true);
    expect(page.shows(say("keys.unknownNote"))).toBe(true);
    expect(page.shows(say("behavior.layerModTap"))).toBe(false);
    lightView.choose("appearance");
    await page.until(() => page.page.querySelector('[data-testid="key-summary"]') !== null, "the summary");
    expect(page.page.querySelector('[data-testid="key-summary"]')!.textContent).toBe(say("keys.unknown"));
  });
});
