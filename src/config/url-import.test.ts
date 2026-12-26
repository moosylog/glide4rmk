import { describe, expect, it } from "vitest";
import { parseLayoutUrl } from "./url-import";

describe("parseLayoutUrl", () => {
  it("rewrites GitHub blob and raw file links to raw.githubusercontent.com", () => {
    expect(parseLayoutUrl("https://github.com/moosylog/layouts/blob/main/my-layout.toml")).toEqual({
      ok: true,
      value: {
        fetchUrl: "https://raw.githubusercontent.com/moosylog/layouts/main/my-layout.toml",
        sourceUrl: "https://github.com/moosylog/layouts/blob/main/my-layout.toml",
        name: "my-layout.toml",
        kind: "github",
      },
    });

    expect(parseLayoutUrl("https://www.github.com/owner/repo/blob/feat/branch/dir/backup.json?plain=1#L10")).toEqual({
      ok: true,
      value: {
        fetchUrl: "https://raw.githubusercontent.com/owner/repo/feat/branch/dir/backup.json",
        sourceUrl: "https://www.github.com/owner/repo/blob/feat/branch/dir/backup.json?plain=1#L10",
        name: "backup.json",
        kind: "github",
      },
    });

    expect(parseLayoutUrl("http://github.com/owner/repo/raw/main/my%20layout.toml")).toEqual({
      ok: true,
      value: {
        fetchUrl: "https://raw.githubusercontent.com/owner/repo/main/my%20layout.toml",
        sourceUrl: "http://github.com/owner/repo/raw/main/my%20layout.toml",
        name: "my layout.toml",
        kind: "github",
      },
    });
  });

  it("accepts raw.githubusercontent.com links directly", () => {
    expect(parseLayoutUrl("https://raw.githubusercontent.com/owner/repo/main/config/board.toml#top")).toEqual({
      ok: true,
      value: {
        fetchUrl: "https://raw.githubusercontent.com/owner/repo/main/config/board.toml",
        sourceUrl: "https://raw.githubusercontent.com/owner/repo/main/config/board.toml#top",
        name: "board.toml",
        kind: "github",
      },
    });
  });

  it("normalizes GitHub Gist page and raw links to gist.githubusercontent.com", () => {
    const id = "0123456789abcdef0123456789abcdef";
    const rev = "abcdef0123456789abcdef0123456789abcdef01";

    expect(parseLayoutUrl(`https://gist.github.com/octocat/${id}`)).toEqual({
      ok: true,
      value: {
        fetchUrl: `https://gist.githubusercontent.com/octocat/${id}/raw`,
        sourceUrl: `https://gist.github.com/octocat/${id}`,
        name: "gist-01234567",
        kind: "gist",
      },
    });

    expect(parseLayoutUrl(`https://gist.github.com/octocat/${id}#file-my_layout-toml`)).toEqual({
      ok: true,
      value: {
        fetchUrl: `https://gist.githubusercontent.com/octocat/${id}/raw`,
        sourceUrl: `https://gist.github.com/octocat/${id}#file-my_layout-toml`,
        name: "my_layout.toml",
        kind: "gist",
      },
    });

    expect(parseLayoutUrl(`https://gist.github.com/${id}`)).toEqual({
      ok: true,
      value: {
        fetchUrl: `https://gist.githubusercontent.com/raw/${id}`,
        sourceUrl: `https://gist.github.com/${id}`,
        name: "gist-01234567",
        kind: "gist",
      },
    });

    expect(parseLayoutUrl(`https://gist.github.com/octocat/${id}/${rev}`)).toEqual({
      ok: true,
      value: {
        fetchUrl: `https://gist.githubusercontent.com/octocat/${id}/raw/${rev}`,
        sourceUrl: `https://gist.github.com/octocat/${id}/${rev}`,
        name: "gist-01234567",
        kind: "gist",
      },
    });

    expect(parseLayoutUrl(`https://gist.githubusercontent.com/octocat/${id}/raw/${rev}/layout.json`)).toEqual({
      ok: true,
      value: {
        fetchUrl: `https://gist.githubusercontent.com/octocat/${id}/raw/${rev}/layout.json`,
        sourceUrl: `https://gist.githubusercontent.com/octocat/${id}/raw/${rev}/layout.json`,
        name: "layout.json",
        kind: "gist",
      },
    });
  });

  it("accepts direct public .toml and .json URLs", () => {
    expect(parseLayoutUrl("  https://example.com/keyboards/custom.TOML?v=2#section  ")).toEqual({
      ok: true,
      value: {
        fetchUrl: "https://example.com/keyboards/custom.TOML?v=2",
        sourceUrl: "https://example.com/keyboards/custom.TOML?v=2#section",
        name: "custom.TOML",
        kind: "direct",
      },
    });

    expect(parseLayoutUrl("https://cdn.example.org/backup.json")).toEqual({
      ok: true,
      value: {
        fetchUrl: "https://cdn.example.org/backup.json",
        sourceUrl: "https://cdn.example.org/backup.json",
        name: "backup.json",
        kind: "direct",
      },
    });
  });

  it.each([
    ["   ", "empty"],
    ["not a url", "not-a-link"],
    ["file:///etc/passwd.toml", "not-web"],
    ["javascript:alert(1)", "not-web"],
    ["ftp://example.com/layout.toml", "not-web"],
    ["https://user:pass@example.com/layout.toml", "password"],
    ["https://github.com/owner/repo", "github-page"],
    ["https://github.com/owner/repo/tree/main/layouts", "github-page"],
    ["https://github.com/owner/repo/blob/main/config/board.keymap", "unsupported-type"],
    ["https://raw.githubusercontent.com/owner/repo/main", "github-page"],
    ["https://gist.github.com/octocat", "github-page"],
    ["https://gist.githubusercontent.com/octocat/0123456789abcdef0123456789abcdef", "github-page"],
    ["https://example.com/", "web-page"],
    ["https://example.com/readme.md", "unsupported-type"],
  ])("refuses %s as %s", (link, code) => {
    expect(parseLayoutUrl(link)).toMatchObject({ ok: false, code });
  });
});
