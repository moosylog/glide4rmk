// The status lights of the Lights panel and the firmware's built-in ones on simulated boards, in both
// voices: the rules you set and the firmware's own lights, read-only.

import { describe, expect, it } from "vitest";
import type { ConnectedBundle } from "../../session/bundle";
import { mockProvider, type BoardSpec } from "../../session/mock/board";
import { glove80Board } from "../../session/mock/glove80";
import { renderInWorkbench } from "../../test/workbench";
import { openBundle } from "../../workbench/open";
import { speak, VOICES } from "../../test/voices";
import { termFor } from "../terms";
import { LightsStatusTab } from "./LightsStatusTab";
import { FirmwareRulesPanel } from "./FirmwareRulesPanel";
import { ConditionalRulesPanel } from "./ConditionalRulesPanel";

async function onBoard(spec: BoardSpec, run: (bundle: ConnectedBundle) => void): Promise<void> {
  const session = await mockProvider(spec).connect();
  try {
    run(await openBundle(session));
  } finally {
    await session.close();
  }
}

const draw = (bundle: ConnectedBundle) => renderInWorkbench(<>
<LightsStatusTab />
<ConditionalRulesPanel />
<FirmwareRulesPanel />
</>, { bundle, state: {} });
const html = (text: string) => text.replaceAll("'", "&#x27;");

describe("status lights", () => {
  it.each(VOICES)("holds the rules you set and the firmware's own lights, which say they cannot change (%s)", async (voice) => {
    speak(voice);
    await onBoard(glove80Board, (bundle) => {
      const page = draw(bundle);
      expect(page).toContain(html(termFor("rgb.statusRules", voice)));
      expect(page).toContain(html(termFor("rules.add", voice)));
      expect(page).toContain(html(termFor("rgb.builtIn", voice)));
      const total = bundle.compiledScenes.length + bundle.conditionalScenes.length;
      expect(total).toBeGreaterThan(0);
      expect(page).toMatch(new RegExp(html(termFor("rgb.builtInLine", voice, { total, active: "\\d+" }))));
    });
  });
});
