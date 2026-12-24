// The real client against a stand-in for a keyboard's firmware, byte for byte:
// what standard RMK's refusals look like by the time the app reads them, and
// what a keyboard that speaks another version does. The frames are those of
// RMK's snapshots (rmk-types/src/protocol/rynk/snapshots/wire_frames.snap).

import { afterEach, describe, expect, it, vi } from "vitest";
import { SessionLog } from "./diagnostics";
import { classifyError, UnreadableKeyError, VersionMismatchError } from "./errors";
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

/** What a stand-in answers beside `ANSWERS`, given the request's payload. */
type Answers = Record<number, (request: number[]) => number[]>;

/** A keyboard that speaks Rynk `minor` of major 0 and knows only `ANSWERS` and `more`. */
function keyboard(minor: number, more: Answers = {}): RynkByteLink {
  const replies = new RynkFrameBuffer();
  return {
    label: "Stand-in",
    async send(frame) {
      const [low, high, seq, ...request] = cobsDecode(frame);
      const command = low | (high << 8);
      const payload = command === 0x0001 ? [0x00, 0x00, minor] : (more[command]?.(request) ?? ANSWERS[command] ?? UNKNOWN_CMD);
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
      await session.close();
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

describe("closing a real connection", () => {
  /** Counts how often sessions free their client: the client's own `free`, let through. */
  const freed = (session: Awaited<ReturnType<typeof openLinkSession>>) =>
    vi.spyOn(Object.getPrototypeOf((session as unknown as { client: object }).client) as { free(): void }, "free");
  afterEach(() => vi.restoreAllMocks());

  it("ends without an error, frees the client, and may be asked twice", async () => {
    const session = await openLinkSession(keyboard(3), hooks);
    const free = freed(session);
    await session.device.capabilities();
    await expect(Promise.all([session.close(), session.close()])).resolves.toBeDefined();
    await expect(session.close()).resolves.toBeUndefined();
    expect(free).toHaveBeenCalledTimes(1);
    await expect(session.device.capabilities()).rejects.toThrow("Session is closed");
  });

  it("works after the link dropped", async () => {
    let unplug = () => {};
    const session = await openLinkSession(keyboard(3), { ...hooks, watchDisconnect: (handler) => ((unplug = handler), () => undefined) });
    const free = freed(session);
    unplug();
    expect(session.disconnected).toBe(true);
    await expect(session.close()).resolves.toBeUndefined();
    await expect(session.close()).resolves.toBeUndefined();
    expect(free).toHaveBeenCalledTimes(1);
  });

  it("works after the keyboard stopped answering in the middle of a request, or while one is under way", async () => {
    const silent = () => {
      const link = keyboard(3);
      const send = link.send.bind(link);
      return { ...link, send: async (frame: Uint8Array) => (cobsDecode(frame)[0] === 0x03 ? undefined : send(frame)) } as RynkByteLink;
    };
    const timedOut = await openLinkSession(silent(), { ...hooks, requestTimeoutMs: 30 });
    const free = freed(timedOut);
    await expect(timedOut.keymap.defaultLayer()).rejects.toThrow("did not answer");
    await expect(timedOut.close()).resolves.toBeUndefined();
    const waiting = await openLinkSession(silent(), hooks);
    const asked = waiting.keymap.defaultLayer().then(() => "answered", () => "failed");
    await new Promise((resolve) => setTimeout(resolve, 5));
    await expect(waiting.close()).resolves.toBeUndefined();
    expect(await asked).toBe("failed");
    expect(free).toHaveBeenCalledTimes(2);
  });
});

const BOOTLOADER_JUMP = 0x0004;
const LOCK_STATUS = 0x0006;
/** `Err(Locked)`. */
const LOCKED = [0x01, 0x07];

describe("a locked keyboard over a link", () => {
  /** The stand-in with its lock; `jumps` counts the jumps to the bootloader it was asked for. */
  function withLock(status: number[]) {
    const asked = { jumps: 0 };
    const link = keyboard(3, {
      0x0002: () => ANSWERS[0x0002].map((byte, at) => (at === 17 ? 0x01 : byte)), // the same, with Bluetooth
      0x0005: () => LOCKED, // StorageReset
      0x0705: () => LOCKED, // ClearBleProfile
      0x0802: () => LOCKED, // GetMatrixState
      [LOCK_STATUS]: () => status,
      [BOOTLOADER_JUMP]: () => ((asked.jumps += 1), LOCKED),
    });
    return { link, asked };
  }

  it("says so to the key test, a reset and forgetting a profile, and before a jump that it would ignore", async () => {
    // LockStatus{true,false,2,[(1,2),(3,4)]}
    const { link, asked } = withLock([0x00, 0x01, 0x00, 0x02, 0x02, 0x01, 0x02, 0x03, 0x04]);
    const { device, close } = await openLinkSession(link, hooks).then((session) => ({ device: session.device, close: () => session.close() }));
    for (const call of [device.matrixState, device.resetStorage, () => device.clearBleProfile(0), device.rebootToBootloader]) {
      const failure = await call().then(() => null, (error: unknown) => error);
      expect(classifyError(failure), String(failure)).toBe("locked");
    }
    expect(asked.jumps).toBe(0);
    await close();
  });

  it.each([
    ["unlocked", [0x00, 0x00, 0x00, 0x00, 0x00]],
    ["without a lock to ask about", UNKNOWN_CMD],
  ])("jumps to the bootloader when it is %s", async (_name, status) => {
    const { link, asked } = withLock(status);
    const session = await openLinkSession(link, hooks);
    await session.device.rebootToBootloader();
    expect(asked.jumps).toBe(1);
    await session.close();
  });
});

const GET_KEY = 0x0101;
const SET_KEY = 0x0102;
const GET_KEYMAP = 0x0107;
const SET_KEYMAP = 0x0108;
const GET_LAYER_NAME = 0x0109;
const NO = [0x00];
/** Standard RMK's `Sticky(Modifier(LShift), profile 4)`: the fork's client reads the bytes as `LayerModTap(2, LAlt, A)`. */
const STICKY_SHIFT = [0x06, 0x02, 0x02, 0x04];

describe("a sticky key of standard RMK's", () => {
  /** The stand-in's one layer of 2 x 3 keys, as it stores them; `named`: it keeps layer names, as the fork does. */
  function holding(keys: number[][], { named = false } = {}) {
    const written: number[][] = [];
    const link = keyboard(3, {
      [GET_KEY]: ([, row, col]) => [0x00, ...keys[row * 3 + col]],
      [SET_KEY]: (request) => (written.push(request), [0x00]),
      [GET_KEYMAP]: ([, row, col]) => {
        const left = keys.slice(row * 3 + col);
        return [0x00, left.length, ...left.flat()];
      },
      [SET_KEYMAP]: (request) => (written.push(request), [0x00]),
      // An occupied layer without a name.
      [GET_LAYER_NAME]: () => (named ? [0x00, 0x01, 0x00] : UNKNOWN_CMD),
    });
    return { link, written };
  }
  const withSession = async (link: RynkByteLink, check: (session: Awaited<ReturnType<typeof openLinkSession>>) => Promise<void>) => {
    const session = await openLinkSession(link, hooks);
    try {
      await check(session);
    } finally {
      await session.close();
    }
  };

  it("reads as a key GLIDE4RMK does not know, and is written back byte for byte", async () => {
    const { link, written } = holding([NO, STICKY_SHIFT, NO, NO, NO, NO]);
    await withSession(link, async (session) => {
      const [{ actions }] = await session.keymap.readAll();
      expect(actions).toEqual(["No", { Unknown: [2, "LAlt", "A"] }, "No", "No", "No", "No"]);
      await session.keymap.setRows(0, 0, ["Transparent", ...actions.slice(1, 3)]);
      expect(written.map((request) => request.join(" ")).join(" ")).toContain(STICKY_SHIFT.join(" "));
    });
  });

  it("is read key by key where a page holds one, so no key takes its neighbor's place", async () => {
    // Sticky(A, profile 0) leaves a byte that reads as a key more, and
    // Sticky(LShift, the default) followed by nothing reads as a key less.
    const { link } = holding([[0x06, 0x01, 0x00, 0x04, 0x00], NO, [0x06, 0x02, 0x02, 0xff], NO, [0x01], NO]);
    await withSession(link, async (session) => {
      await expect(session.keymap.readAll()).rejects.toBeInstanceOf(UnreadableKeyError);
    });
  });

  it("that cannot be read at all fails the read in a sentence", async () => {
    const { link } = holding([NO, [0x06, 0x01, 0x00, 0x04, 0xff], NO, NO, NO, NO]);
    await withSession(link, async (session) => {
      const failure = await session.keymap.readAll().then(() => null, (error: unknown) => error);
      expect(failure).toBeInstanceOf(UnreadableKeyError);
      expect(String((failure as Error).message)).not.toMatch(/decode|trailing|GetKey/i);
    });
  });

  it("is the fork's own key on a keyboard that keeps layer names", async () => {
    const { link } = holding([NO, STICKY_SHIFT, NO, NO, NO, NO], { named: true });
    await withSession(link, async (session) => {
      expect((await session.keymap.readAll())[0].actions[1]).toEqual({ LayerModTap: [2, "LAlt", "A"] });
    });
  });
});
