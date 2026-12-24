import { beforeEach, describe, expect, it, vi } from "vitest";
import { RYNK_USAGE, RYNK_USAGE_PAGES } from "../rynk-link";

// The handshake is what distinguishes two keyboards of the same model, so the
// wasm client stands in for it: `handshakes` decides which links connect.
const handshakes = new Set<string>();

vi.mock("../../vendor/rynk-wasm/rynk_wasm", () => ({
  connect: (link: { label: string }) =>
    handshakes.has(link.label)
      ? Promise.resolve({ label: link.label })
      : Promise.reject(new Error("protocol mismatch")),
}));
vi.mock("../wasm", () => ({ initWasm: () => Promise.resolve() }));
vi.mock("../link-session", () => ({
  REQUEST_TIMEOUT_MS: 5_000,
  LinkSession: class {
    client: { label: string };
    link: { close(): Promise<void> };
    constructor(client: { label: string }, link: { close(): Promise<void> }) {
      this.client = client;
      this.link = link;
    }
    close() {
      return this.link.close();
    }
  },
}));

const { webHidProvider } = await import("./index");

function device(productName: string): HIDDevice {
  const listeners: unknown[] = [];
  return {
    productName,
    vendorId: 0x16c0,
    productId: 0x27db,
    opened: false,
    collections: [{ usagePage: RYNK_USAGE_PAGES[0], usage: RYNK_USAGE }],
    open() {
      (this as { opened: boolean }).opened = true;
      return Promise.resolve();
    },
    close: () => Promise.resolve(),
    sendReport: () => Promise.resolve(),
    addEventListener: (_: string, fn: unknown) => listeners.push(fn),
    removeEventListener: () => undefined,
  } as unknown as HIDDevice;
}

/** What the browser has granted and can see now, and who listens for arrivals. */
let present: HIDDevice[] = [];
const arrivals = new Set<(ev: { device: HIDDevice }) => void>();

function install(picked?: HIDDevice) {
  present = picked ? [picked] : [];
  const requestDevice = vi.fn(() => Promise.resolve(picked ? [picked] : []));
  (globalThis as { navigator?: unknown }).navigator = {
    hid: {
      requestDevice,
      getDevices: () => Promise.resolve([...present]),
      addEventListener: (type: string, fn: (ev: { device: HIDDevice }) => void) => {
        if (type === "connect") arrivals.add(fn);
      },
      removeEventListener: (type: string, fn: (ev: { device: HIDDevice }) => void) => {
        if (type === "connect") arrivals.delete(fn);
      },
    },
  };
  return requestDevice;
}

describe("WebHID provider device selection", () => {
  beforeEach(() => {
    handshakes.clear();
    delete (globalThis as { navigator?: unknown }).navigator;
  });

  it("uses Chromium's chooser instead of silently taking the first grant", async () => {
    const working = device("Glove80");
    handshakes.add("Glove80");
    const requestDevice = install(working);

    const session = (await webHidProvider.connect()) as unknown as { client: { label: string } };

    expect(session.client.label).toBe("Glove80");
    expect(requestDevice).toHaveBeenCalledOnce();
  });

  it("prompts when nothing is granted yet", async () => {
    const working = device("Glove80");
    handshakes.add("Glove80");
    const requestDevice = install(working);

    const session = (await webHidProvider.connect()) as unknown as { client: { label: string } };

    expect(session.client.label).toBe("Glove80");
    expect(requestDevice).toHaveBeenCalledOnce();
  });

  it("reconnects the last device without opening the picker", async () => {
    const working = device("Glove80");
    handshakes.add("Glove80");
    const requestDevice = install(working);
    const original = await webHidProvider.connect();
    await original.close();

    await webHidProvider.reconnect();

    expect(requestDevice).toHaveBeenCalledOnce();
  });

  it("finds a keyboard that comes back as a new object", async () => {
    handshakes.add("Glove80");
    const before = device("Glove80");
    const requestDevice = install(before);
    await (await webHidProvider.connect()).close();

    present = [];
    await expect(webHidProvider.reconnect()).rejects.toThrow("not available");
    expect(webHidProvider.needsChoice?.()).toBe(true);

    const onReturn = vi.fn();
    const stop = webHidProvider.awaitReturn!(onReturn);
    const after = device("Glove80");
    present = [after];
    for (const listener of arrivals) listener({ device: after });
    stop();
    expect(onReturn).toHaveBeenCalledOnce();
    expect(arrivals.size).toBe(0);

    await webHidProvider.reconnect();
    expect(after.opened).toBe(true);
    expect(webHidProvider.needsChoice?.()).toBe(false);
    expect(requestDevice).toHaveBeenCalledOnce();
  });

  it("notices another keyboard, and never takes one the user refused", async () => {
    handshakes.add("Glove80");
    handshakes.add("Go60");
    const first = device("Glove80");
    install(first);
    await (await webHidProvider.connect()).close();

    const putBack = webHidProvider.holdDevice!();
    const onReturn = vi.fn();
    const stop = webHidProvider.awaitReturn!(onReturn);
    const go60 = device("Go60");
    present = [go60];
    for (const listener of arrivals) listener({ device: go60 });
    expect(onReturn).toHaveBeenCalledOnce();

    const other = (await webHidProvider.reconnect()) as unknown as { client: { label: string }; close(): Promise<void> };
    expect(other.client.label).toBe("Go60");
    await other.close();
    putBack(true);
    expect(webHidProvider.needsChoice?.()).toBe(true);
    await expect(webHidProvider.reconnect()).rejects.toThrow("not available");

    // The first one is still the one looked for, the refused one still there.
    const back = device("Glove80");
    present = [go60, back];
    await (await webHidProvider.reconnect()).close();
    expect(back.opened).toBe(true);
    stop();
  });

  it("refuses a second keyboard of the same model too", async () => {
    handshakes.add("Glove80");
    const first = device("Glove80");
    install(first);
    await (await webHidProvider.connect()).close();

    const putBack = webHidProvider.holdDevice!();
    const second = device("Glove80");
    present = [second];
    await (await webHidProvider.reconnect()).close();
    putBack(true);
    await expect(webHidProvider.reconnect()).rejects.toThrow("not available");

    const back = device("Glove80");
    present = [second, back];
    await (await webHidProvider.reconnect()).close();
    expect(back.opened).toBe(true);
  });

  it("does not guess between two matching keyboards", async () => {
    handshakes.add("Glove80");
    install(device("Glove80"));
    await webHidProvider.connect();

    present = [device("Glove80"), device("Glove80")];

    await expect(webHidProvider.reconnect()).rejects.toThrow("Cannot tell which");
    expect(webHidProvider.needsChoice?.()).toBe(true);
  });

  it("lets a retry choose a different device after a failed handshake", async () => {
    const stale = device("Glove80 (old firmware)");
    const working = device("Glove80");
    const firstRequest = install(stale);

    await expect(webHidProvider.connect()).rejects.toThrow("protocol mismatch");
    expect(firstRequest).toHaveBeenCalledOnce();

    handshakes.add("Glove80");
    const requestDevice = install(working);
    const session = (await webHidProvider.connect()) as unknown as { client: { label: string } };

    expect(session.client.label).toBe("Glove80");
    expect(requestDevice).toHaveBeenCalledOnce();
  });
});
