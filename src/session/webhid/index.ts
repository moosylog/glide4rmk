// WebHID backend: the vendored rynk-wasm client over a raw-HID byte link.
// Chromium-only — WebHID has not shipped in Firefox or Safari.

import { sessionLog } from "../diagnostics";
import { openLinkSession } from "../open-link";
import type { SessionProvider } from "../types";
import { hidByteLink, isRynkInterface, openRynkHidDevice, requestRynkDevice } from "./link";

/** The last keyboard that connected. Chromium gives a new HIDDevice after a
 * replug or reboot, so it is found again by what it is (ADR 0110). WebHID shows
 * no serial number: `twin` says another one like it was there too. */
interface Remembered {
  device: HIDDevice;
  twin: boolean;
}

let remembered: Remembered | null = null;
let choose = false;
/** Rynk keyboards that appeared since the drop. */
const arrived = new Set<HIDDevice>();
/** Those the user refused: never taken again without the chooser. */
const declined = new WeakSet<HIDDevice>();

function sameKeyboard(a: HIDDevice, b: HIDDevice) {
  return (
    a.vendorId === b.vendorId &&
    a.productId === b.productId &&
    a.productName === b.productName &&
    isRynkInterface(a)
  );
}

export const webHidProvider: SessionProvider = {
  kind: "webhid",
  title: "USB (WebHID)",
  description:
    "Connect to a Rynk keyboard over USB. Requires a Chromium-based browser (Chrome, Edge).",
  available: () => typeof navigator !== "undefined" && "hid" in navigator,
  async connect() {
    // Always let Chromium choose the physical keyboard. Reusing the first
    // grant is ambiguous as soon as two compatible boards are connected.
    // requestDevice must remain the first await so the click's user activation
    // is still available to the browser-owned chooser.
    return await rememberedSession(await requestRynkDevice());
  },
  async reconnect() {
    const known = remembered;
    if (!known) throw new Error("No WebHID keyboard has been connected yet");
    // Never prompt here: the retries run without a click.
    const granted = (await navigator.hid.getDevices()).filter((device) => !declined.has(device));
    const matches = granted.filter((device) => sameKeyboard(device, known.device));
    sessionLog.event(`webhid reconnect: ${granted.length} granted, ${matches.length} matching`);
    // The very same object is the same keyboard; a new one only if it cannot be another.
    let device = matches.includes(known.device)
      ? known.device
      : matches.length === 1 && !known.twin
        ? matches[0]
        : null;
    // None like it: one plugged in meanwhile is another keyboard, and the app asks.
    if (!matches.length) {
      const others = granted.filter((other) => arrived.has(other));
      if (others.length === 1) device = others[0];
    }
    choose = device === null;
    if (!device) {
      throw new Error(
        matches.length
          ? "Cannot tell which keyboard is yours."
          : "The keyboard is not available. Plug it in.",
      );
    }
    return rememberedSession(device);
  },
  needsChoice: () => choose,
  holdDevice() {
    const held = remembered;
    arrived.clear();
    return (turnedDown) => {
      if (turnedDown) {
        if (remembered && remembered.device !== held?.device) declined.add(remembered.device);
        arrived.clear();
        choose = true;
      }
      remembered = held;
    };
  },
  awaitReturn(onReturn) {
    const handler = (ev: { device: HIDDevice }) => {
      if (!remembered || !isRynkInterface(ev.device)) return;
      sessionLog.event("webhid: a keyboard appeared");
      arrived.add(ev.device);
      onReturn();
    };
    navigator.hid.addEventListener("connect", handler);
    return () => navigator.hid.removeEventListener("connect", handler);
  },
};

async function rememberedSession(device: HIDDevice) {
  const connected = await session(device);
  declined.delete(device);
  const granted = await navigator.hid.getDevices().catch(() => []);
  remembered = {
    device,
    twin: granted.some((other) => other !== device && sameKeyboard(other, device)),
  };
  choose = false;
  return connected;
}

async function session(device: HIDDevice) {
  await openRynkHidDevice(device);
  return openLinkSession(hidByteLink(device), {
    kind: "webhid",
    watchDisconnect(onUnplug) {
      const handler = (ev: { device: HIDDevice }) => {
        if (ev.device === device) onUnplug();
      };
      navigator.hid.addEventListener("disconnect", handler);
      return () => navigator.hid.removeEventListener("disconnect", handler);
    },
  });
}
