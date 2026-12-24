// The real client against a stand-in for a keyboard's firmware, byte for byte:
// what standard RMK's refusals look like by the time the app reads them, and
// what a keyboard that speaks another version does. The frames are those of
// RMK's snapshots (rmk-types/src/protocol/rynk/snapshots/wire_frames.snap).

import { describe, expect, it } from "vitest";
import { SessionLog } from "./diagnostics";
import { VersionMismatchError } from "./errors";
import { openLinkSession } from "./open-link";
import type { RynkByteLink } from "./rynk-link";
import { RynkFrameBuffer } from "./rynk-link";
import { isUnsupportedError } from "./unsupported";

const bytes = (hex: string) => hex.split(" ").map((byte) => parseInt(byte, 16));

/** What standard RMK answers, by command: the reply's payload, `Ok` first. */
const ANSWERS: Record<number, number[]> = {
  // DeviceCapabilities{1..17}: one layer, 2 x 3 keys, 4 encoders, 5 combos.
  0x0002: bytes("00 01 02 03 04 05 06 07 08 01 09 0a 0b 01 00 01 0c 00 0d 0e 01 03 0f 10 11 01"),
  0x0103: bytes("00 02"),
  0x0801: bytes("00 01"),
};
/** `Err(UnknownCmd)`. */
const UNKNOWN_CMD = [0x01, 0x06];

function cobsDecode(frame: Uint8Array): number[] {
  const out: number[] = [];
  for (let at = 0; at < frame.length && frame[at] !== 0; ) {
    const code = frame[at];
    out.push(...frame.subarray(at + 1, at + code));
    at += code;
    if (code < 0xff && at < frame.length && frame[at] !== 0) out.push(0);
  }
  return out;
}

function cobsEncode(data: number[]): Uint8Array {
  const out: number[] = [];
  let block: number[] = [];
  for (const byte of [...data, 0]) {
    if (byte === 0) {
      out.push(block.length + 1, ...block);
      block = [];
    } else block.push(byte);
  }
  return new Uint8Array([...out, 0]);
}

/** A keyboard that speaks Rynk `minor` of major 0 and knows only `ANSWERS`. */
function keyboard(minor: number): RynkByteLink {
  const replies = new RynkFrameBuffer();
  return {
    label: "Stand-in",
    async send(frame) {
      const [low, high, seq] = cobsDecode(frame);
      const command = low | (high << 8);
      const payload = command === 0x0001 ? [0x00, 0x00, minor] : (ANSWERS[command] ?? UNKNOWN_CMD);
      replies.push(cobsEncode([low, high, seq, ...payload]));
    },
    recv: () => replies.recv(),
    close: async () => replies.end(),
    end: () => replies.end(),
  };
}

/** The refusals are the point here, so they are not printed. */
const quiet = Object.assign(new SessionLog(), { request: () => undefined, event: () => undefined });
const hooks = { kind: "webhid" as const, watchDisconnect: () => () => undefined, log: quiet };

describe("standard RMK over a link", () => {
  it("opens, and what it lacks fails as unsupported, in its own words", async () => {
    const session = await openLinkSession(keyboard(3), hooks);
    try {
      expect(await session.device.capabilities()).toMatchObject({ num_layers: 1, num_rows: 2, num_cols: 3 });
      const lacked: Record<string, () => Promise<unknown>> = {
        combos: () => session.combos.readAll(),
        "layer names": () => session.keymap.getLayerMetadata(0),
        "behavior options": () => session.behavior.options(),
        profiles: () => session.behavior.profiles(),
        "hold triggers": () => session.behavior.holdTriggerPositions(),
        "auto-mouse layers": () => session.behavior.autoMouseLayers(),
        pointing: () => session.pointing.get(),
        "maintenance mode": () => session.device.maintenanceMode(),
        "modifier state": () => session.device.modifierState(),
        build: () => session.device.buildInfo(),
      };
      for (const [what, read] of Object.entries(lacked)) {
        const failure = await read().then(() => null, (error: unknown) => error);
        expect(isUnsupportedError(failure), `${what}: ${String(failure)}`).toBe(true);
      }
      // GetLayerState has a fallback: the default layer and the highest one that is on.
      expect(await session.keymap.layerState()).toEqual({ defaultLayer: 2, activeLayers: [2, 1], complete: false });
    } finally {
      await session.close().catch(() => undefined);
    }
  });

  it.each([
    [2, true],
    [4, false],
  ])("does not open at version 0.%i, and says which side is behind", async (minor, keyboardIsOlder) => {
    const failure = await openLinkSession(keyboard(minor), hooks).then(() => null, (error: unknown) => error);
    expect(failure).toBeInstanceOf(VersionMismatchError);
    expect(failure).toMatchObject({ code: "version", keyboard: `0.${minor}`, app: "0.3", keyboardIsOlder });
  });
});
