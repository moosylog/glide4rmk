import { describe, expect, it, vi } from "vitest";
import { mockProvider } from "../session/mock/board";
import { glove80Board } from "../session/mock/glove80";
import { openBundle } from "./open";

// The order things happen in: the Rynk client must be loaded before the board
// is read, so no screen can call into it before it is ready; the file
// converter waits for a file (todo 77).
const order = vi.hoisted(() => [] as string[]);
vi.mock("../session/wasm", async (original) => ({
  ...(await original<typeof import("../session/wasm")>()),
  initWasm: () => {
    order.push("rynk");
    return Promise.resolve();
  },
}));
vi.mock("../config/document", async (original) => ({
  ...(await original<typeof import("../config/document")>()),
  initConfigWasm: () => {
    order.push("converter");
    return Promise.resolve();
  },
}));

describe("opening a board", () => {
  it("loads the Rynk client before anything is read, and not the file converter, for a simulated board too", async () => {
    const session = await mockProvider(glove80Board).connect();
    const info = session.device.info.bind(session.device);
    vi.spyOn(session.device, "info").mockImplementation(() => {
      order.push("read");
      return info();
    });
    try {
      await openBundle(session);
    } finally {
      await session.close();
    }
    expect(order[0]).toBe("rynk");
    expect(order).toContain("read");
    expect(order).not.toContain("converter");
  });
});
