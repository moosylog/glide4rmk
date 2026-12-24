// @vitest-environment happy-dom
// The Status tab's Advanced cards (ADR 0121): every kind is made, recoloured
// and removed on the layer shown; a recoloured light is still its card's after
// a save; and MoErgo's Magic layer shows every light it makes on a card.

import { describe, expect, it } from "vitest";
import { loadCatalog, parseDocument } from "../../config/document";
import { exportChecked } from "../../config/transfer";
import { cardsOnLayer, slotColors } from "../../model/lighting/status-cards";
import { keyCards } from "../../model/lighting/status-match";
import { ruleFromWire } from "../../session/lighting-rules";
import { glove80Board } from "../../session/mock/glove80";
import { mountWorkbench, type Mounted } from "../../test/mount";
import { KeymapCenter } from "../keymap/KeymapCenter";
import { LightsEditor } from "./LightsEditor";

const BLUE = { r: 0x3b, g: 0x82, b: 0xf6 };

async function open() {
  const page = await mountWorkbench(
    <>
      <KeymapCenter />
      <LightsEditor size={300} />
    </>,
    { board: { ...glove80Board, seedScenes: [], seedRuntimeConditionalScenes: [] }, mode: "draft" },
  );
  await page.dispatch({ type: "show", layer: 0 });
  await page.click(page.button(/Indicators/));
  return page;
}

const rules = (page: Mounted) => page.state().want.runtimeConditionalScenes;
const card = (page: Mounted, id: string) => page.page.querySelector<HTMLElement>(`[data-status-card="${id}"]`)!;
const keysOf = (page: Mounted, id: string, layer = 0) => cardsOnLayer(rules(page), layer).get(id) ?? [];

/** Opens the panel's first state colour and picks blue. */
async function paintBlue(page: Mounted) {
  const row = page.page.querySelector<HTMLElement>("[data-status-panel] [data-color-row] button[aria-expanded]")!;
  await page.click(row);
  await page.click(page.button("#3B82F6"));
}

/** The card has the same keys and colours in the file the layout saves to, read again. */
async function keptInFile(page: Mounted, id: string) {
  const { bundle, session } = page.bench;
  const catalog = await loadCatalog(session, page.state(), bundle.extensionEffectNames, bundle.extensionPaletteNames);
  const saved = exportChecked(page.state(), catalog, "toml", undefined, [], bundle.topology);
  const read = (parseDocument(saved.text, catalog).snapshot.lighting!.conditional_scenes ?? []).map(ruleFromWire);
  expect([...cardsOnLayer(read, 0)]).toEqual([...cardsOnLayer(rules(page), 0)]);
  expect([...slotColors(read, 0, id)]).toEqual([...slotColors(rules(page), 0, id)]);
}

const KINDS = ["battery:0", "bluetooth:0", "usb", "effects", "policy", "maintenance", "layer:2"];

describe("the Advanced status cards", () => {
  it.each(KINDS)("make, recolour and remove %s, still recognised in the saved file", async (id) => {
    const page = await open();
    await page.click(page.canvasKey(1, 0));
    await page.click(card(page, id));
    expect(keysOf(page, id)).toHaveLength(1);
    await paintBlue(page);
    expect([...slotColors(rules(page), 0, id).values()]).toContainEqual(BLUE);

    await keptInFile(page, id);

    await page.click(page.button(/Delete the /));
    expect(rules(page)).toEqual([]);
  });

  it("makes a battery bar from keys picked on the board, edited and removed as one", async () => {
    const page = await open();
    await page.click(card(page, "battery:0"));
    for (const row of [1, 2, 3]) await page.click(page.canvasKey(row, 0));
    await page.click(page.button(/^Done/));
    expect(keysOf(page, "battery:0")).toHaveLength(3);
    expect(page.page.querySelector("[data-status-keys]")).toBeNull();
    await paintBlue(page);
    expect([...slotColors(rules(page), 0, "battery:0").values()]).toContainEqual(BLUE);
    await keptInFile(page, "battery:0");
    await page.click(page.button(/Delete the /));
    expect(rules(page)).toEqual([]);
  });

  it("shows every light of MoErgo's Magic layer on a card", async () => {
    const page = await open();
    await page.run(() => page.bench.io.apply("set_magic_layer", {}));
    const layer = page.state().want.metadata.findIndex((slot) => slot.name === "Magic");
    await page.dispatch({ type: "show", layer });
    const made = rules(page).filter((rule) => rule.cell.conditions.layer?.layer === layer);
    expect(made.length).toBeGreaterThan(0);
    const owned = new Set(made.flatMap((rule) => keyCards(rules(page), layer, rule.cell.led_id).flatMap((each) => each.rules.map((one) => one.rule))));
    expect(made.filter((rule) => !owned.has(rule))).toEqual([]);
    for (const id of cardsOnLayer(rules(page), layer).keys()) expect(card(page, id)?.dataset.set).toBe("true");
  });

  it("points a status light rule at a key picked on the board", async () => {
    const page = await open();
    await page.click(page.button("Add rule"));
    await page.click(page.button("Choose on the board"));
    await page.click(page.canvasKey(2, 0));
    const led = page.bench.bundle.model.keys.find((key) => key.row === 2 && key.col === 0)!.ledId;
    expect(rules(page)[0].cell.led_id).toBe(led);
  });
});
