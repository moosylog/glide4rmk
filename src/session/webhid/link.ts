// WebHID byte link for the Rynk raw-HID interface (RYNK_USAGE_PAGES /
// RYNK_USAGE). The 32-byte report split lives in the shared rynk-link module;
// this file is only the WebHID plumbing.

import {
  RYNK_USAGE,
  RYNK_USAGE_PAGES,
  RynkFrameBuffer,
  isRynkUsage,
  toReports,
  type RynkByteLink,
} from "../rynk-link";

export type { RynkByteLink } from "../rynk-link";

export function isRynkInterface(device: HIDDevice): boolean {
  return device.collections.some((c) => isRynkUsage(c.usagePage ?? -1, c.usage ?? -1));
}

/** Show the browser device picker and return the chosen Rynk interface. */
export async function requestRynkDevice(): Promise<HIDDevice> {
  const devices = await navigator.hid.requestDevice({
    filters: RYNK_USAGE_PAGES.map((usagePage) => ({ usagePage, usage: RYNK_USAGE })),
  });
  // Chromium returns every HID interface of the chosen physical device; pick
  // the Rynk collection, not a look-alike raw interface.
  const device = devices.find(isRynkInterface) ?? devices[0];
  if (!device) throw new Error("No Rynk device chosen");
  return device;
}

/** Opening usually takes milliseconds; Windows can leave it hanging. */
export const OPEN_TIMEOUT_MS = 5_000;

export async function openRynkHidDevice(device: HIDDevice): Promise<HIDDevice> {
  if (device.opened) return device;
  const opening = device.open();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let gaveUp = false;
  // An open that succeeds after the limit is closed again.
  opening.then(() => (gaveUp ? device.close() : undefined)).catch(() => undefined);
  try {
    await Promise.race([
      opening,
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => {
          gaveUp = true;
          reject(new Error(`The keyboard did not open within ${OPEN_TIMEOUT_MS / 1000} seconds`));
        }, OPEN_TIMEOUT_MS);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
  return device;
}

/** How to retire the link that holds a device, when another takes it over. */
const holders = new WeakMap<HIDDevice, () => void>();

export function hidByteLink(device: HIDDevice): RynkByteLink {
  // A canceled attempt may still be on this device: it must neither talk
  // over the new link nor close the device under it.
  holders.get(device)?.();
  let replaced = false;
  const buffer = new RynkFrameBuffer();
  const onReport = (event: HIDInputReportEvent) => {
    buffer.push(new Uint8Array(event.data.buffer, event.data.byteOffset, event.data.byteLength));
  };
  device.addEventListener("inputreport", onReport);
  holders.set(device, () => {
    replaced = true;
    buffer.end();
    device.removeEventListener("inputreport", onReport);
  });
  return {
    label: device.productName || "Rynk (WebHID)",
    async send(bytes) {
      if (replaced) throw new Error("Session is closed");
      for (const report of toReports(bytes)) {
        await device.sendReport(0, report);
      }
    },
    recv: () => buffer.recv(),
    async close() {
      buffer.end();
      device.removeEventListener("inputreport", onReport);
      if (!replaced) await device.close().catch(() => undefined);
    },
    end: () => buffer.end(),
  };
}
