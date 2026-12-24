import { describe, expect, it, vi } from "vitest";
import { createRecovery, type RecoveryHooks } from "./recovery";
import type { RynkSession, SessionProvider } from "./types";

const session = () => ({ close: vi.fn(() => Promise.resolve()) }) as unknown as RynkSession;

function setup(over: Partial<SessionProvider>, delaysMs: number[] = [0, 1]) {
  let appear = () => {};
  const unwatch = vi.fn();
  const provider = {
    reconnect: vi.fn(() => Promise.reject(new Error("gone"))),
    connect: vi.fn(() => Promise.resolve(session())),
    awaitReturn: (onReturn: () => void) => {
      appear = onReturn;
      return unwatch;
    },
    ...over,
  } as unknown as SessionProvider;
  const hooks = {
    delaysMs,
    wait: () => Promise.resolve(),
    load: vi.fn((opened: RynkSession) => Promise.resolve(opened)),
    same: vi.fn((_: RynkSession) => true),
    askOther: vi.fn((_: RynkSession) => Promise.resolve(false)),
    onDeclined: vi.fn(),
    onRecovered: vi.fn(),
    onFailed: vi.fn(),
  } satisfies RecoveryHooks<RynkSession>;
  const recovery = createRecovery(provider, session(), hooks);
  return { provider, hooks, recovery, unwatch, appear: () => appear() };
}

describe("recovery", () => {
  it("reconnects when the keyboard appears after the attempts ran out", async () => {
    const back = session();
    const reconnect = vi.fn(() => Promise.reject(new Error("gone")));
    const { hooks, recovery, unwatch, appear } = setup({ reconnect });
    recovery.start();
    await vi.waitFor(() => expect(hooks.onFailed).toHaveBeenCalled());

    reconnect.mockImplementation(() => Promise.resolve(back) as Promise<never>);
    appear();

    await vi.waitFor(() => expect(hooks.onRecovered).toHaveBeenCalledWith(back));
    expect(unwatch).toHaveBeenCalled();
  });

  it("opens the chooser inside the click when a choice is needed", async () => {
    const { provider, hooks, recovery } = setup({ needsChoice: () => true });
    recovery.start();
    await vi.waitFor(() => expect(hooks.onFailed).toHaveBeenCalled());

    recovery.reconnect();

    expect(provider.connect).toHaveBeenCalledOnce();
    await vi.waitFor(() => expect(hooks.onRecovered).toHaveBeenCalled());
  });

  it("closes what arrives after Cancel, and can reconnect again", async () => {
    let arrive = (_: RynkSession) => {};
    const reconnect = vi.fn(() => new Promise<RynkSession>((done) => (arrive = done)));
    const { hooks, recovery, unwatch } = setup({ reconnect });
    recovery.start();
    await vi.waitFor(() => expect(reconnect).toHaveBeenCalled());

    recovery.cancel();
    const late = session();
    arrive(late);
    await vi.waitFor(() => expect(late.close).toHaveBeenCalled());
    expect(unwatch).toHaveBeenCalled();
    expect(hooks.load).not.toHaveBeenCalled();
    expect(hooks.onRecovered).not.toHaveBeenCalled();
    expect(hooks.onFailed).not.toHaveBeenCalled();

    recovery.reconnect();
    const next = session();
    arrive(next);
    await vi.waitFor(() => expect(hooks.onRecovered).toHaveBeenCalledWith(next));
  });

  it("asks about another keyboard, and takes it from a fresh read", async () => {
    const other = session();
    const { hooks, recovery } = setup({ reconnect: () => Promise.resolve(other) });
    hooks.same.mockReturnValue(false);
    hooks.askOther.mockResolvedValue(true);
    recovery.start();

    await vi.waitFor(() => expect(hooks.onRecovered).toHaveBeenCalledWith(other));
    expect(hooks.load).toHaveBeenCalledTimes(2);
    expect(other.close).not.toHaveBeenCalled();
  });

  it("closes a refused keyboard, puts the device back and keeps listening", async () => {
    const other = session();
    const first = session();
    const reconnect = vi.fn(() => Promise.resolve(other));
    const putBack = vi.fn();
    const { hooks, recovery, unwatch, appear } = setup({ reconnect, holdDevice: () => putBack });
    hooks.same.mockImplementation((value) => value === first);
    recovery.start();

    await vi.waitFor(() => expect(hooks.onDeclined).toHaveBeenCalled());
    expect(other.close).toHaveBeenCalled();
    expect(putBack).toHaveBeenCalledWith(true);
    expect(unwatch).not.toHaveBeenCalled();

    reconnect.mockResolvedValue(first);
    appear();
    await vi.waitFor(() => expect(hooks.onRecovered).toHaveBeenCalledWith(first));
    expect(hooks.askOther).toHaveBeenCalledOnce();
  });

  it("goes on when the first keyboard returns while the question is open", async () => {
    const first = session();
    const reconnect = vi.fn(() => Promise.resolve(session()));
    const { hooks, recovery, appear } = setup({ reconnect });
    let answer = (_: boolean) => {};
    hooks.same.mockImplementation((value) => value === first);
    hooks.askOther.mockImplementation(() => new Promise((done) => (answer = done)));
    recovery.start();
    await vi.waitFor(() => expect(hooks.askOther).toHaveBeenCalled());

    reconnect.mockResolvedValue(first);
    appear();
    answer(false);
    await vi.waitFor(() => expect(hooks.onRecovered).toHaveBeenCalledWith(first));
  });
});
