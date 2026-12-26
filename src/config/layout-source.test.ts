// A file or a link, read into `{ name, text }` or one error code.

import { afterEach, describe, expect, it, vi } from "vitest";
import { fixtureText } from "../test/harness";
import { MAX_LAYOUT_BYTES, readLayoutSource, refusedLayout, type SourceError } from "./layout-source";

const answer = (body: BodyInit, init: ResponseInit = {}) => vi.fn<typeof fetch>(async () => new Response(body, init));
const code = async (result: ReturnType<typeof readLayoutSource>) => {
  const read = await result;
  return read.ok ? "ok" : read.error.code;
};
const LINK = "https://example.com/a.toml";
const GIST = "https://gist.github.com/octocat/0123456789abcdef0123456789abcdef";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("a file", () => {
  it("is read with its name", async () => {
    expect(await readLayoutSource(new File(["x = 1"], "mine.toml"))).toEqual({
      ok: true,
      layout: { name: "mine.toml", text: "x = 1" },
    });
  });

  it.each([
    ["photo.png", "x", "unsupported-type"],
    ["a.toml", "\0\0", "unsupported-type"],
    ["a.toml", "  \n", "empty-file"],
    ["a.json", "<!DOCTYPE html><html></html>", "web-page"],
    ["a.toml", "x".repeat(MAX_LAYOUT_BYTES + 1), "too-large"],
  ])("%s is refused as it should be", async (name, text, expected) => {
    expect(await code(readLayoutSource(new File([text], name)))).toBe(expected);
  });
});

describe("a link", () => {
  it("downloads the raw file straight from its host", async () => {
    const fetch = answer("x = 1");
    const read = await readLayoutSource("https://github.com/o/r/blob/main/travel.toml", { fetch });
    expect(read).toEqual({ ok: true, layout: { name: "travel.toml", text: "x = 1" } });
    expect(fetch.mock.calls[0][0]).toBe("https://raw.githubusercontent.com/o/r/main/travel.toml");
  });

  it("takes a gist's file name from the answer", async () => {
    const fetch = answer("{}", { headers: { "content-disposition": 'inline; filename="shared.json"' } });
    expect(await readLayoutSource(GIST, { fetch })).toMatchObject({ ok: true, layout: { name: "shared.json" } });
  });

  it("decides the type by name and content, as for a file", async () => {
    const fetch = answer("x", { headers: { "content-disposition": "inline" } });
    expect(await code(readLayoutSource(GIST, { fetch }))).toBe("ok");
    expect(await code(readLayoutSource(GIST, { fetch: answer("\0") }))).toBe("unsupported-type");
  });

  it.each([
    [404, "not-found"],
    [401, "denied"],
    [403, "denied"],
    [502, "server"],
  ])("answers %i as %s", async (status, expected) => {
    expect(await code(readLayoutSource(LINK, { fetch: answer("no", { status }) }))).toBe(expected);
  });

  it("refuses web pages, empty files and a stated length over 5 MB", async () => {
    const html = { headers: { "content-type": "text/html" } };
    expect(await code(readLayoutSource(LINK, { fetch: answer("x", html) }))).toBe("web-page");
    expect(await code(readLayoutSource(LINK, { fetch: answer("<html></html>") }))).toBe("web-page");
    expect(await code(readLayoutSource(LINK, { fetch: answer(" ") }))).toBe("empty-file");
    const long = { headers: { "content-length": String(MAX_LAYOUT_BYTES + 1) } };
    expect(await code(readLayoutSource(LINK, { fetch: answer("x", long) }))).toBe("too-large");
  });

  it("stops reading once the body passes 5 MB", async () => {
    let pulled = 0;
    const stopped = vi.fn();
    const endless = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulled += 1;
        controller.enqueue(new Uint8Array(1024 * 1024).fill(97));
      },
      cancel: stopped,
    });
    expect(await code(readLayoutSource(LINK, { fetch: answer(endless) }))).toBe("too-large");
    expect(stopped).toHaveBeenCalled();
    expect(pulled).toBeLessThan(10);
  });

  it("tells offline from a host that blocks the download", async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(async () => {
      throw new TypeError("Failed to fetch");
    });
    vi.stubGlobal("navigator", { onLine: true });
    expect(await code(readLayoutSource(LINK, { fetch }))).toBe("blocked");
    vi.stubGlobal("navigator", { onLine: false });
    expect(await code(readLayoutSource(LINK, { fetch }))).toBe("offline");
  });

  const never = vi.fn<typeof fetch>(
    (_, init) =>
      new Promise((_resolve, reject) => {
        const stop = () => reject(new DOMException("Aborted", "AbortError"));
        if (init?.signal?.aborted) stop();
        init?.signal?.addEventListener("abort", stop);
      }),
  );

  it("gives up after its time, and stops when cancelled", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const slow = code(readLayoutSource(LINK, { fetch: never, timeoutMs: 1000 }));
    await vi.advanceTimersByTimeAsync(1000);
    expect(await slow).toBe("timeout");

    const controller = new AbortController();
    const cancelled = code(readLayoutSource(LINK, { fetch: never, signal: controller.signal }));
    controller.abort();
    expect(await cancelled).toBe("cancelled");
  });

  it("asks nothing for a link it refuses", async () => {
    const fetch = vi.fn<typeof globalThis.fetch>();
    expect(await code(readLayoutSource("ftp://example.com/a.toml", { fetch }))).toBe("not-web");
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("a layout that was read and will not open", () => {
  it("is another board's, or unreadable", () => {
    const wrong: SourceError = refusedLayout({ name: "a.toml", text: "rows = 5\ncols = 12" }, "no");
    expect(wrong).toMatchObject({ code: "wrong-board", board: "a 5x12 keyboard" });
    expect(refusedLayout({ name: "a.toml", text: fixtureText("plain") }, "why")).toEqual({
      code: "unreadable",
      name: "a.toml",
      detail: "why",
    });
  });
});
