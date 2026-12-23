// A layout's add-on modules (ADR 0028) through the workbench: one Undo step,
// kept in the file the layout is saved to, read back when it opens, and what a
// Flow sees as the board's extras.

import { describe, expect, it } from "vitest";
import { exportDocument } from "../config/transfer";
import { modulesFromFile, withModules } from "../config/add-ons";
import { offlineGlove80Catalog } from "../session/offline/glove80";
import { openOfflineDocument } from "../session/offline/document";
import { withTestWorkbench, type TestWorkbench } from "../test/harness";
import { describe as describeImage } from "../operations/describe";
import { flowBoard } from "./flows";

/** A plain Glove80 layout in Draft: add-ons need the board, not a rich layout. */
const onGlove80 = (check: (bench: TestWorkbench) => Promise<void>) => withTestWorkbench({ fixture: "plain" }, { mode: "draft" }, check);

describe("the Glove80's touchpad modules", () => {
  it("are one Undo step each, and change no key", async () => {
    await onGlove80(async ({ io, state }) => {
      const keys = state().want.layers;
      io.setNotes({ modules: ["lh-cirque", "rh-cirque"] });
      expect(state().notes.modules).toEqual(["lh-cirque", "rh-cirque"]);
      expect(state().history.past).toHaveLength(1);
      expect(state().want.layers).toBe(keys);
      await io.travel("undo");
      expect(state().notes.modules).toEqual([]);
      await io.travel("redo");
      expect(state().notes.modules).toEqual(["lh-cirque", "rh-cirque"]);
    });
  });

  it("are saved with the layout and read back (MoErgo JSON: config/add-ons.test.ts)", async () => {
    await onGlove80(async ({ io, state }) => {
      io.setNotes({ modules: ["rh-cirque"] });
      const toml = exportDocument(state(), offlineGlove80Catalog(), "toml");
      expect(toml.split("\n")[0]).toBe('# hardware_modules = "rh-cirque"');
      expect(modulesFromFile(toml, "toml")).toEqual(["rh-cirque"]);
    });
  });

  // The Glove80's firmware drives no module, so nothing offers or draws them
  // (ADR 0083): a file's modules must still open and save as they are.
  it.each(["toml", "moergo-json"] as const)("open from a %s file and save it byte for byte", async (format) => {
    let file = "";
    await onGlove80(async ({ state }) => {
      file = withModules(exportDocument(state(), offlineGlove80Catalog(), format), format, ["lh-cirque", "rh-cirque"]);
    });
    const opened = openOfflineDocument(file);
    const workspace = { name: "layout", sourceText: file, format };
    await withTestWorkbench(opened.session, { mode: "draft", connected: (bundle) => void (bundle.workspace = workspace) }, async ({ state }) => {
      expect(state().notes.modules).toEqual(["lh-cirque", "rh-cirque"]);
      expect(exportDocument(state(), offlineGlove80Catalog(), format)).toBe(file);
    });
  });

  it("make the board's extras what a Flow reads: pointing only when a touchpad is fitted", async () => {
    await onGlove80(async ({ state, bundle }) => {
      const extras = (modules: string[]) => describeImage(state().want, flowBoard(bundle, ["pointing"], modules)).board.extras;
      expect(extras([])).toEqual([]);
      expect(extras(["lh-cirque"])).toEqual(["pointing"]);
    });
  });
});
