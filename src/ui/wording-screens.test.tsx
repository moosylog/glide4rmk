// The screens that moved their words into ui/shared/terms.ts, drawn in both voices:
// each shows the term in the voice it is in, and never the other voice's word
// where the two differ.

import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { newRule } from "../model/lighting/rules";
import { glove80Board } from "../session/mock/glove80";
import { ortho60Board } from "../session/mock/ortho60";
import { renderInWorkbench, renderOnBoard } from "../test/workbench";
import { speak, VOICES } from "../test/voices";
import { TransformsTab } from "./advanced/TransformsTab";
import { AllBehaviors } from "./behaviors/AllBehaviors";
import { BehaviorLibrary } from "./behaviors/BehaviorLibrary";
import { BleCard } from "./device/BleCard";
import { CheckLayoutWindow } from "./check/CheckLayoutWindow";
import { BuildCard } from "./device/BuildCard";
import { DangerZone } from "./device/DangerZone";
import { DiagnosticsCard, LightingReport } from "./device/DiagnosticsCard";
import { IdentityCard } from "./device/IdentityCard";
import { MatrixTester } from "./device/MatrixTester";
import { ConnectionChip } from "./draft/ConnectionChip";
import { LightsKeyTab } from "./lighting/LightsKeyTab";
import { LightsStatusTab } from "./lighting/LightsStatusTab";
import { ConditionalRulesPanel } from "./lighting/ConditionalRulesPanel";
import { LightsEffects } from "../test/lights";
import { EffectTimingFields } from "./lighting/EffectEditor";
import { BackgroundPanel } from "./lighting/BackgroundPanel";
import { RuleEditor } from "./lighting/rules/RuleEditor";
import { DetailsSection } from "./properties/DetailsSection";
import { RoomSection } from "./properties/RoomSection";
import { LayerLightsSection } from "./properties/LayerLightsSection";
import { SidePanel } from "./sidepanel/SidePanel";
import { ComboList } from "./sidepanel/ComboList";
import { SettingsBody } from "./SettingsPanel";
import { getSavedWording, getWording, setSessionWording, setWording, termFor, type TermId, type Wording } from "./shared/terms";

const caps = { num_layers: 12, max_combos: 32, max_morses: 16, max_macros: 4, max_forks: 8, ble_enabled: true, num_ble_profiles: 4, is_split: true, num_split_peripherals: 1 };

/** Escape HTML entities as React's static markup does for apostrophes and ampersands. */
const escapeHtml = (text: string) => text.replaceAll("&", "&amp;").replaceAll("'", "&#x27;");

/** The term's text in `voice` is there; the other voice's is not, where they differ. */
function speaks(html: string, voice: Wording, ...ids: TermId[]) {
  const other: Wording = voice === "technical" ? "friendly" : "technical";
  for (const id of ids) {
    const mine = escapeHtml(termFor(id, voice));
    const theirs = escapeHtml(termFor(id, other));
    expect(html, `${id} in ${voice}`).toContain(mine);
    if (theirs !== mine && !mine.includes(theirs)) {
      expect(html, `${id} not in ${other}`).not.toContain(`>${theirs}<`);
    }
  }
}

describe.each(VOICES)("in the %s voice", (voice) => {
  it("Properties → Details and Room name the keyboard and what it holds", async () => {
    speak(voice);
    const html = renderInWorkbench(<DetailsSection />, { bundle: { caps, model: { name: "Glove80" } } }, { workspaceName: "x", migrationTarget: null });
    speaks(html, voice, "layout.keyboard");
    speaks(await renderOnBoard(glove80Board, <RoomSection />), voice, "room.combos", "room.morse", "room.forks", "room.keyLights");
  });

  it("the Behavior Library and All your behaviors name their kinds", () => {
    speak(voice);
    const library = renderInWorkbench(<BehaviorLibrary kinds={["morse", "forks"]} />);
    speaks(library, voice, "section.usage", "section.morse", "section.forks");
    const all = renderInWorkbench(<AllBehaviors />);
    expect(all).toContain('aria-label="Terminology"');
  });

  it("the connection chip names Draft and the keyboard", () => {
    speak(voice);
    speaks(renderInWorkbench(<ConnectionChip />, { bundle: { session: { kind: "mock" }, info: { product_name: "" } } }), voice, "send.draft", "area.device");
  });

  it("the Bluetooth card names its profiles", () => {
    speak(voice);
    const html = renderInWorkbench(<BleCard />, { bundle: { caps } });
    expect(html).toContain(termFor("ble.profiles", voice));
  });

  it("the Guard window speaks in the chosen voice", () => {
    speak(voice);
    const html = renderInWorkbench(
      <CheckLayoutWindow />,
      { bundle: { caps } },
      { workspaceName: "x", migrationTarget: null },
    );
    speaks(html, voice, "check.title", "check.allGood");
  });

  it("Settings keeps showing the saved default, whatever a pill chose", () => {
    speak(voice);
    const html = renderToStaticMarkup(<SettingsBody onCode={() => {}} />);
    expect(getWording()).toBe(voice);
    expect(html).toMatch(new RegExp(`aria-pressed="true"[^>]*>${getSavedWording() === "friendly" ? "Friendly" : "RMK"}<|aria-checked="true"[^>]*>${getSavedWording() === "friendly" ? "Friendly" : "RMK"}<`));
  });

  it("the side panel and combo list speak in both voices", async () => {
    speak(voice);
    const panel = await renderOnBoard(glove80Board, <SidePanel />);
    speaks(panel, voice, "layers.heading", "section.combos");
    const combos = await renderOnBoard(glove80Board, <ComboList />);
    speaks(combos, voice, "combo.create", "combo.allLayers");
    const empty = renderInWorkbench(<ComboList />, { bundle: { caps } });
    speaks(empty, voice, "combo.create", "combo.empty");
  });

  it("Transforms speak in both voices", async () => {
    speak(voice);
    const transforms = await renderOnBoard(glove80Board, <TransformsTab nav={null} />);
    speaks(transforms, voice, "transform.osSwap.title", "transform.osSwap.desc", "transform.osSwap.run");
  });

  it("This keyboard's and Test keys' cards speak in both voices", async () => {
    speak(voice);
    const draw = (node: ReactElement) => renderOnBoard(glove80Board, node);
    speaks(await draw(<IdentityCard />), voice, "device.identity", "device.vidPid", "device.rmkFirmware", "device.rynkProtocol");
    speaks(await draw(<BuildCard build={null} />), voice, "device.build");
    speaks(await draw(<MatrixTester />), voice, "device.testMatrix");
    speaks(await draw(<DiagnosticsCard />), voice, "device.diagnostics");
    speaks(await draw(<LightingReport />), voice, "device.lightingReport");
    speaks(await draw(<DangerZone />), voice, "device.dangerZone", "device.bootloaderAction", "device.wipeAction");
  });

  it("the Lights panel's Key tab and Custom timing fields speak in both voices", async () => {
    speak(voice);
    const tab = await renderOnBoard(glove80Board, <LightsKeyTab ledId={0} />);
    speaks(tab, voice, "keyLight.off", "keyLight.below");
    const blink = renderToStaticMarkup(<EffectTimingFields kind="Blink" timing={{ periodMs: 600, duty: 50, stepMs: 40, phaseMs: 0 }} onTiming={() => {}} />);
    speaks(blink, voice, "lightTiming.period", "lightTiming.duty", "lightTiming.phase");
    const breathe = renderToStaticMarkup(<EffectTimingFields kind="Breathe" timing={{ periodMs: 600, duty: 50, stepMs: 40, phaseMs: 0 }} onTiming={() => {}} />);
    speaks(breathe, voice, "lightTiming.period", "lightTiming.step", "lightTiming.phase");
  });

  it("each layer's lights, the effects and the status lights speak in both voices", async () => {
    speak(voice);
    const layers = await renderOnBoard(glove80Board, <LayerLightsSection />);
    speaks(layers, voice, "rgb.layerSettings", "rgb.policyTop", "rgb.policyStack", "rgb.wakeLayers");
    const effects = await renderOnBoard(glove80Board, <LightsEffects />);
    speaks(effects, voice, "rgb.effect", "rgb.palette", "rgb.background");
    const bg = await renderOnBoard(ortho60Board, <BackgroundPanel />);
    speaks(bg, voice, "rgb.background", "rgb.bgValue");
    const status = await renderOnBoard(glove80Board, <LightsStatusTab />);
    speaks(status, voice, "lighting.statusSetups");
    speaks(await renderOnBoard(glove80Board, <ConditionalRulesPanel />), voice, "rules.add");
    const rule = {
      ...newRule(0, { Solid: { color: { r: 255, g: 0, b: 0 } } }),
      connection: { transport: "Ble" as const, profile: undefined, ble_state: undefined, bonded: undefined, usb_connected: undefined },
    };
    const editor = await renderOnBoard(
      glove80Board,
      <RuleEditor rule={rule} number={1} edit={() => {}} onClose={() => {}} ledName={() => "K0"} numLayers={2} nameOf={(n) => `L${n}`} nodes={[0, 1]} />,
    );
    speaks(editor, voice, "rules.condLayer", "rules.condOutputMode", "rules.condBattery", "device.connection", "device.transport", "rules.bleState", "rules.bondedSlot", "rules.condEffects", "rules.condLocks", "rgb.effect");
  });
});

describe("the voice", () => {
  it("follows a pill for every screen, until a default is saved", () => {
    expect(getWording()).toBe("technical");
    setSessionWording("friendly");
    expect(getWording()).toBe("friendly");
    expect(getSavedWording()).toBe("technical");
    setWording("technical");
    expect(getWording()).toBe("technical");
  });

  it("goes back to the default when the workbench ends (the test setup ends one after each test)", () => {
    expect(getWording()).toBe("technical");
  });
});
