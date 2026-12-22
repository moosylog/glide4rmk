import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RYNK_USAGE, RYNK_USAGE_PAGES } from "../rynk-link";
import { hidByteLink, OPEN_TIMEOUT_MS, openRynkHidDevice, requestRynkDevice } from "./link";

function device(
  name: string,
  usagePage: number = RYNK_USAGE_PAGES[0],
  usage: number = RYNK_USAGE,
): HIDDevice {
  return {
    productName: name,
    opened: false,
    collections: [{ usagePage, usage }],
  } as unknown as HIDDevice;
}

describe("WebHID device chooser", () => {
  beforeEach(() => {
    delete (globalThis as { navigator?: unknown }).navigator;
  });

  it("asks Chromium for every Rynk usage page and keeps the Rynk interface", async () => {
    const keyboard = device("Glove80", 0xff14);
    const requestDevice = vi.fn(() =>
      Promise.resolve([device("Glove80 keyboard interface", 0x01, 0x06), keyboard]),
    );
    (globalThis as { navigator?: unknown }).navigator = { hid: { requestDevice } };

    await expect(requestRynkDevice()).resolves.toBe(keyboard);
    expect(requestDevice).toHaveBeenCalledWith({
      filters: RYNK_USAGE_PAGES.map((usagePage) => ({ usagePage, usage: RYNK_USAGE })),
    });
  });

  it("reports a cancelled chooser", async () => {
    (globalThis as { navigator?: unknown }).navigator = {
      hid: { requestDevice: () => Promise.resolve([]) },
    };

    await expect(requestRynkDevice()).rejects.toThrow("No Rynk device chosen");
  });
});

describe("WebHID open and take-over", () => {
  afterEach(() => vi.useRealTimers());

  it("gives up on an open that hangs and closes it if it succeeds later", async () => {
    vi.useFakeTimers();
    let finish = () => {};
    const close = vi.fn(() => Promise.resolve());
    const stuck = { opened: false, open: () => new Promise<void>((done) => (finish = done)), close } as unknown as HIDDevice;

    const failed = expect(openRynkHidDevice(stuck)).rejects.toThrow("did not open");
    await vi.advanceTimersByTimeAsync(OPEN_TIMEOUT_MS);
    await failed;

    finish();
    await vi.advanceTimersByTimeAsync(0);
    expect(close).toHaveBeenCalledOnce();
  });

  it("keeps a replaced link from talking or closing the device", async () => {
    const close = vi.fn(() => Promise.resolve());
    const sendReport = vi.fn(() => Promise.resolve());
    const shared = { close, sendReport, addEventListener: () => {}, removeEventListener: () => {} } as unknown as HIDDevice;
    const old = hidByteLink(shared);
    const current = hidByteLink(shared);

    await expect(old.send(new Uint8Array([1]))).rejects.toThrow("closed");
    await old.close();
    expect(close).not.toHaveBeenCalled();
    expect(sendReport).not.toHaveBeenCalled();
    await current.close();
    expect(close).toHaveBeenCalledOnce();
  });
});
