import { describe, expect, it } from "vitest";
import { findLiveWrites, isLiveWriteChecked, LIVE_WRITE_WHY } from "./live-writes";
import { readSourcesUnder } from "./sources";

describe("nothing writes to the keyboard but the write path", () => {
  it("applies to every source file outside the write path, not to tests, test helpers or the vendor client", () => {
    for (const path of ["src/workbench/io-keys.ts", "src/workbench/host.ts", "src/workbench/draft/send.ts", "src/operations/lighting.ts", "src/ui/keymap/KeymapCenter.tsx", "src/App.tsx"]) {
      expect(isLiveWriteChecked(path), path).toBe(true);
    }
    for (const path of ["src/workbench/io-keys.test.ts", "src/ui/Screen.click.test.tsx", "src/sync/write.ts", "src/session/link.ts", "src/test/harness.ts", "src/vendor/rynk-wasm/rynk_wasm.d.ts", "src/jq-web.d.ts"]) {
      expect(isLiveWriteChecked(path), path).toBe(false);
    }
  });

  it("fails on a write call in a file outside the old scope, workbench/io-*.ts", () => {
    const found = findLiveWrites({
      "src/workbench/host.ts": "session.keymap.setKey(0, 0, 0, a);",
      "src/workbench/draft/send.ts": "await session.lighting.replaceScenes(cells);",
      "src/operations/lighting.ts": "session.device.setName(name);",
      "src/ui/keymap/KeymapCenter.tsx": "session.keymap.deleteKey(0);",
      "src/sync/write.ts": "session.keymap.setKey(0, 0, 0, a);",
      "src/test/harness.ts": "session.keymap.setKey(0, 0, 0, a);",
    });
    expect(found.map((one) => `${one.from} ${one.to}`)).toEqual([
      "src/workbench/host.ts session.keymap.setKey",
      "src/workbench/draft/send.ts session.lighting.replaceScenes",
      "src/operations/lighting.ts session.device.setName",
      "src/ui/keymap/KeymapCenter.tsx session.keymap.deleteKey",
    ]);
  });

  it("finds a session write, however deep, and leaves reads and try-out lights alone", () => {
    const found = findLiveWrites({
      "src/workbench/io-keys.ts": "session.keymap.setKey(0, 0, 0, a); session.keymap.getEncoder(1, 0);",
      "src/workbench/io-lighting.ts": "await session.lighting.conditionalScenes.replace(cells); session.lighting.state();",
      "src/workbench/io-try-out.ts": "session.lighting.replaceOverlay(cells); session.lighting.clearOverlay(); session.lighting.setState(s);",
    });
    expect(found.map((one) => `${one.from} ${one.to}`)).toEqual([
      "src/workbench/io-keys.ts session.keymap.setKey",
      "src/workbench/io-lighting.ts session.lighting.conditionalScenes.replace",
      "src/workbench/io-try-out.ts session.lighting.setState",
    ]);
  });

  it("lets the device part write device settings and nothing else, and no other part write them (ADR 0056)", () => {
    const found = findLiveWrites({
      "src/workbench/io-device.ts": "session.device.switchBleProfile(1); session.device.setAutoSwitchTransport(true); session.keymap.setKey(0, 0, 0, a);",
      "src/workbench/io-settings.ts": "session.device.setSplitCentralLatency(policy);",
    });
    expect(found.map((one) => `${one.from} ${one.to}`)).toEqual([
      "src/workbench/io-device.ts session.keymap.setKey",
      "src/workbench/io-settings.ts session.device.setSplitCentralLatency",
    ]);
  });

  it("finds none in the tree", () => {
    const found = findLiveWrites(readSourcesUnder("src"));
    expect(found, `${LIVE_WRITE_WHY}\n${found.map((one) => `${one.from}: ${one.to}`).join("\n")}`).toEqual([]);
  });
});
