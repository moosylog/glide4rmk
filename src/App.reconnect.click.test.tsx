// @vitest-environment happy-dom
// The app through a swapped cable (ADR 0110): connect, change a key, drop the
// link, come back as the same keyboard or another one.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { profileById } from "./model/boards/profiles";
import { memorySession, type BoardSpec } from "./session/mock/board";
import { profileBoard } from "./session/mock/from-profile";
import { glove80Board } from "./session/mock/glove80";
import type { SessionProvider } from "./session/types";
import { MessageHost } from "./ui/shared/messages/MessageHost";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const glove = (serial_number: string): BoardSpec => ({ ...glove80Board, info: { ...glove80Board.info, serial_number } });
const go60 = profileBoard(profileById("go60")!);

/** The one transport: `present` is what is plugged in, `drop` pulls the cable. */
const usb = vi.hoisted(() => ({ present: null as unknown, drop: () => {}, opened: [] as unknown[] }));

vi.mock("./session", () => ({
  sessionProviders: (): SessionProvider[] => {
    const open = async () => {
      if (!usb.present) throw new Error("The keyboard is not available. Plug it in.");
      const session = memorySession(usb.present as BoardSpec, "webhid");
      session.onDisconnect = (handler) => (usb.drop = handler);
      usb.opened.push({ close: vi.spyOn(session, "close") });
      return session;
    };
    return [{ kind: "webhid", title: "USB", description: "", available: () => true, connect: open, reconnect: open }];
  },
}));

let root: Root | null = null;
afterEach(async () => {
  await act(async () => root?.unmount());
  root = null;
  document.body.innerHTML = "";
  localStorage.clear();
});

const text = () => document.body.textContent ?? "";
const find = (selector: string, name?: RegExp) =>
  [...document.querySelectorAll<HTMLElement>(selector)].find((el) => !name || name.test(el.textContent ?? ""));

async function until(check: () => unknown, what: string) {
  for (let tries = 0; tries < 600; tries++) {
    if (check()) return;
    await act(() => new Promise((done) => setTimeout(done, 10)));
  }
  throw new Error(`never: ${what}\n${text().slice(0, 600)}`);
}

async function press(el: Element | undefined, type = "click") {
  if (!el) throw new Error(`nothing to ${type}`);
  await act(async () => {
    el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, button: type === "click" ? 0 : 2 }));
  });
}

/** Connects a Glove80, leaves one key unsent, and pulls its cable. */
async function editThenPull() {
  usb.opened.length = 0;
  usb.present = glove("FIRST");
  const host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
  await act(async () => root!.render(<><App /><MessageHost /></>));
  await until(() => find("button", /USB/), "the start screen");
  await press(find("button", /USB/));
  const key = () => document.querySelector('svg [data-key-row="2"][data-key-col="2"][role=button]') ?? undefined;
  await until(key, "the board");
  await press(key());
  await press(key(), "contextmenu");
  await press(find("[role=menuitem]", /Clear key/));
  await until(() => /Review & send/.test(text()), "a change in the draft");
  // A cable is never pulled faster than the draft is kept.
  await until(() => Object.keys(localStorage).some((name) => name.includes("FIRST") && localStorage.getItem(name)), "the draft kept");
  usb.present = null;
}

/** The cable is pulled and this is plugged in before the first attempt. */
async function swapTo(spec: BoardSpec) {
  usb.present = spec;
  await act(async () => usb.drop());
}

const asked = () => /This is a different keyboard/.test(text());
const unsent = () => /Review & send/.test(text());
const answer = async (label: RegExp) => press(find("dialog button", label));
const closes = (opened: unknown) => (opened as { close: unknown }).close;

describe("a reconnect", { timeout: 60_000 }, () => {
  it("goes on as before with the same keyboard", async () => {
    await editThenPull();
    await swapTo(glove("FIRST"));
    await until(() => usb.opened.length === 2 && /change.* from before/.test(text()), "the kept draft");
    expect(asked()).toBe(false);
  });

  it.each([
    ["another Glove80", glove("SECOND")],
    ["another model", go60],
  ])("asks about %s, and opens it without the first one's draft", async (_, other) => {
    await editThenPull();
    await swapTo(other);
    await until(asked, "the question");
    await answer(/Open it/);
    await until(() => !asked() && !/not connected|Reconnecting/.test(text()) && /Up to date/.test(text()), "the other keyboard");
    expect(unsent()).toBe(false);
    expect(text()).not.toContain("from before");

    // The first one returns: its draft is still offered.
    await swapTo(glove("FIRST"));
    await until(asked, "the question again");
    await answer(/Open it/);
    await until(() => /change.* from before/.test(text()), "the first keyboard's draft");
  });

  it("stays in Draft, not connected, on Keep editing", async () => {
    await editThenPull();
    await swapTo(glove("SECOND"));
    await until(asked, "the question");
    await answer(/Keep editing/);
    await until(() => /not connected/.test(text()), "not connected");
    expect(unsent() || /kept for when it is back/.test(text())).toBe(true);
    expect(text()).toContain("Not reconnected.");
    expect(closes(usb.opened[1])).toHaveBeenCalled();

    // Choosing it again with Reconnect asks again.
    await press(find("button", /^Reconnect$/));
    await until(asked, "the question again");
    await answer(/Keep editing/);
    await until(() => /not connected/.test(text()) && !asked(), "still not connected");

    usb.present = glove("FIRST");
    await press(find("button", /^Reconnect$/));
    await until(() => !/not connected/.test(text()) && /change.* from before/.test(text()), "the first keyboard back");
  });
});
