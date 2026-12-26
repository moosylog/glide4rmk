// Which links name a public layout file (GitHub, GitHub Gist, or a direct
// .toml / .json URL) and where each is downloaded from. Pure: the download is
// config/layout-source.ts.

export type LayoutUrlKind = "github" | "gist" | "direct";

export interface ResolvedLayoutUrl {
  /** The normalized URL to download from (for example, raw.githubusercontent.com). */
  fetchUrl: string;
  /** The trimmed URL as entered. */
  sourceUrl: string;
  /** Display filename for the workspace and transfer reports. */
  name: string;
  /** Where the link points. */
  kind: LayoutUrlKind;
}

/** Why a link cannot be downloaded, told before any request. The words for
 *  each are on the screen's side (ui/shared/terms-open.ts). */
export type LayoutUrlError =
  | "empty"
  | "not-a-link"
  | "not-web"
  | "password"
  | "github-page"
  | "unsupported-type"
  | "web-page";

export type LayoutUrlResult =
  | { ok: true; value: ResolvedLayoutUrl }
  | { ok: false; code: LayoutUrlError; name?: string };

/** A layout file already read into memory, with the name shown for it. */
export interface LayoutText {
  name: string;
  text: string;
}

export const SUPPORTED_EXT = /\.(toml|json)$/i;
const GIST_ID = /^[0-9a-f]{10,}$/i;
const LEGACY_GIST_ID = /^\d+$/;
const FULL_SHA = /^[0-9a-f]{40}$/i;
const SHORT_SHA = /^[0-9a-f]{7,40}$/i;
const GIST_FILE_HASH = /^#file-(.+)-(toml|json)$/i;

const isGistId = (segment: string): boolean => GIST_ID.test(segment) || LEGACY_GIST_ID.test(segment);

export function decodeSegment(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

function gistNameFromHash(hash: string): string | undefined {
  const match = GIST_FILE_HASH.exec(hash);
  return match ? `${match[1]}.${match[2].toLowerCase()}` : undefined;
}

function unsupportedFileError(name: string): { ok: false; code: LayoutUrlError; name: string } {
  return { ok: false, code: "unsupported-type", name };
}

const refused = (code: LayoutUrlError) => ({ ok: false as const, code });

function parseGitHubUrl(segments: string[], sourceUrl: string): LayoutUrlResult {
  if (segments.length >= 5 && (segments[2] === "blob" || segments[2] === "raw")) {
    const [owner, repo, , ...rest] = segments;
    const fileName = decodeSegment(rest[rest.length - 1]);
    if (!SUPPORTED_EXT.test(fileName)) return unsupportedFileError(fileName);
    const fetchUrl = `https://raw.githubusercontent.com/${owner}/${repo}/${rest.join("/")}`;
    return { ok: true, value: { fetchUrl, sourceUrl, name: fileName, kind: "github" } };
  }
  return refused("github-page");
}

function parseRawGitHubUrl(url: URL, segments: string[], sourceUrl: string): LayoutUrlResult {
  if (segments.length < 4) {
    return refused("github-page");
  }
  const fileName = decodeSegment(segments[segments.length - 1]);
  if (!SUPPORTED_EXT.test(fileName)) return unsupportedFileError(fileName);
  const fetchUrl = `https://raw.githubusercontent.com/${segments.join("/")}${url.search}`;
  return { ok: true, value: { fetchUrl, sourceUrl, name: fileName, kind: "github" } };
}

function gistRawFileName(afterRaw: string[], hash: string, gistId: string): { ok: true; name: string } | { ok: false; code: LayoutUrlError; name?: string } {
  if (afterRaw.length === 0) {
    return { ok: true, name: gistNameFromHash(hash) ?? `gist-${gistId.slice(0, 8)}` };
  }
  const last = decodeSegment(afterRaw[afterRaw.length - 1]);
  const isCommitOnly = afterRaw.length === 1 && FULL_SHA.test(last);
  if (isCommitOnly) {
    return { ok: true, name: gistNameFromHash(hash) ?? `gist-${gistId.slice(0, 8)}` };
  }
  if (!SUPPORTED_EXT.test(last)) return unsupportedFileError(last);
  return { ok: true, name: last };
}

function parseGistPageUrl(url: URL, segments: string[], sourceUrl: string): LayoutUrlResult {
  if (segments.length === 1 && isGistId(segments[0])) {
    const gistId = segments[0];
    return {
      ok: true,
      value: {
        fetchUrl: `https://gist.githubusercontent.com/raw/${gistId}`,
        sourceUrl,
        name: gistNameFromHash(url.hash) ?? `gist-${gistId.slice(0, 8)}`,
        kind: "gist",
      },
    };
  }
  if (segments.length >= 2 && isGistId(segments[1])) {
    const [user, gistId, ...rest] = segments;
    if (rest.length === 0) {
      return {
        ok: true,
        value: {
          fetchUrl: `https://gist.githubusercontent.com/${user}/${gistId}/raw`,
          sourceUrl,
          name: gistNameFromHash(url.hash) ?? `gist-${gistId.slice(0, 8)}`,
          kind: "gist",
        },
      };
    }
    if (rest[0] === "raw") {
      const checked = gistRawFileName(rest.slice(1), url.hash, gistId);
      if (!checked.ok) return checked;
      return {
        ok: true,
        value: {
          fetchUrl: `https://gist.githubusercontent.com/${user}/${gistId}/${rest.join("/")}`,
          sourceUrl,
          name: checked.name,
          kind: "gist",
        },
      };
    }
    if (rest.length === 1 && SHORT_SHA.test(rest[0])) {
      return {
        ok: true,
        value: {
          fetchUrl: `https://gist.githubusercontent.com/${user}/${gistId}/raw/${rest[0]}`,
          sourceUrl,
          name: gistNameFromHash(url.hash) ?? `gist-${gistId.slice(0, 8)}`,
          kind: "gist",
        },
      };
    }
    return refused("github-page");
  }
  return refused("github-page");
}

function parseRawGistUrl(url: URL, segments: string[], sourceUrl: string): LayoutUrlResult {
  if (segments.length >= 2 && segments[0] === "raw" && isGistId(segments[1])) {
    const checked = gistRawFileName(segments.slice(2), url.hash, segments[1]);
    if (!checked.ok) return checked;
    return {
      ok: true,
      value: {
        fetchUrl: `https://gist.githubusercontent.com/${segments.join("/")}${url.search}`,
        sourceUrl,
        name: checked.name,
        kind: "gist",
      },
    };
  }
  if (segments.length >= 3 && isGistId(segments[1]) && segments[2] === "raw") {
    const checked = gistRawFileName(segments.slice(3), url.hash, segments[1]);
    if (!checked.ok) return checked;
    return {
      ok: true,
      value: {
        fetchUrl: `https://gist.githubusercontent.com/${segments.join("/")}${url.search}`,
        sourceUrl,
        name: checked.name,
        kind: "gist",
      },
    };
  }
  return refused("github-page");
}

/** Validates and normalizes a user-pasted layout URL without making any network call. */
export function parseLayoutUrl(input: string): LayoutUrlResult {
  const sourceUrl = input.trim();
  if (!sourceUrl) {
    return refused("empty");
  }
  let url: URL;
  try {
    url = new URL(sourceUrl);
  } catch {
    return refused("not-a-link");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    return refused("not-web");
  }
  if (url.username || url.password) {
    return refused("password");
  }

  const host = url.hostname.toLowerCase();
  const segments = url.pathname.split("/").filter(Boolean);

  if (host === "github.com" || host === "www.github.com") {
    return parseGitHubUrl(segments, sourceUrl);
  }
  if (host === "raw.githubusercontent.com") {
    return parseRawGitHubUrl(url, segments, sourceUrl);
  }
  if (host === "gist.github.com") {
    return parseGistPageUrl(url, segments, sourceUrl);
  }
  if (host === "gist.githubusercontent.com") {
    return parseRawGistUrl(url, segments, sourceUrl);
  }

  if (segments.length === 0 || url.pathname.endsWith("/")) {
    return refused("web-page");
  }
  const fileName = decodeSegment(segments[segments.length - 1]);
  if (!SUPPORTED_EXT.test(fileName)) return unsupportedFileError(fileName);
  const fetchUrl = `${url.origin}${url.pathname}${url.search}`;
  return { ok: true, value: { fetchUrl, sourceUrl, name: fileName, kind: "direct" } };
}
