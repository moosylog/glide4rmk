// Open's words: the one place that takes a file or a link (ui/OpenLayout.tsx)
// and every reason it gives for not opening one (config/layout-source.ts).
// Each error leads with what did not happen and says what to do next.

import type { SourceErrorCode } from "../../config/layout-source";

type Words = { technical: string; friendly: string };
const same = (words: string): Words => ({ technical: words, friendly: words });

const ERRORS: Record<`open.error.${SourceErrorCode}`, Words> = {
  "open.error.empty": same("Nothing to open yet: paste a link, or choose a file."),
  "open.error.not-a-link": {
    technical: "Not opened: that is not a URL. Paste the whole address, starting with https://.",
    friendly: "Not opened: that is not a link. Copy the whole address, starting with https://.",
  },
  "open.error.not-web": same("Not opened: only links that start with https:// or http:// work."),
  "open.error.password": same("Not opened: links with a user name or password are not supported. Download the file and choose it."),
  "open.error.github-page": {
    technical: "Not opened: that is a GitHub or Gist page, not a file. Open the .toml or .json file there and copy its link.",
    friendly: "Not opened: that link shows a folder or page, not one file. Click the layout file on GitHub, then copy its link.",
  },
  "open.error.unsupported-type": same("Not opened: {name} is not a layout file. Pick a .toml or .json file."),
  "open.error.not-found": same("Not opened: there is no file at that link. Check the link, and that the file is public."),
  "open.error.denied": same("Not opened: the site refused access. Only public files open by link; download it and choose the file."),
  "open.error.server": {
    technical: "Not opened: the server answered {status}. Try again later, or download the file and choose it.",
    friendly: "Not opened: the site has a problem ({status}). Try again later, or download the file and choose it.",
  },
  "open.error.offline": same("Not opened: you are offline. Connect to the internet and try again, or choose a file."),
  "open.error.blocked": {
    technical: "Not opened: the download failed; the host may not allow it (CORS). Download the file and choose it.",
    friendly: "Not opened: that site would not hand the file to this page. Download it yourself, then choose the file.",
  },
  "open.error.timeout": same("Not opened: the download took too long. Try again, or download the file and choose it."),
  "open.error.too-large": same("Not opened: {name} is over 5 MB, too big for a layout. Pick the layout file."),
  "open.error.empty-file": same("Not opened: {name} is empty. Save the layout again, or pick another file."),
  "open.error.web-page": same("Not opened: that is a web page, not a layout file. Use the link to the .toml or .json file itself."),
  "open.error.unreadable": same("Not opened: {name} could not be read as a layout. Pick another file."),
  "open.error.wrong-board": same("Not opened: {name} is for {board}. Pick a Glove80 or Go60 layout."),
  "open.error.not-one-file": same("Not opened: drop one file, not a folder or several."),
  "open.error.cancelled": same("Cancelled. Nothing changed."),
};

export const OPEN_TERMS = {
  ...ERRORS,
  "open.titleOpen": same("Open a layout"),
  "open.titleImport": same("Import a layout"),
  "open.choose": same("Choose a file, or drop it here"),
  "open.linkLabel": same("Or paste a link"),
  "open.submitOpen": same("Open layout"),
  "open.submitImport": same("Import layout"),
  "open.barOpen": same("Open…"),
  "open.barImport": same("Import…"),
  "open.downloading": same("Downloading…"),
  "open.opening": same("Opening…"),
  "open.cancelDownload": same("Cancel download"),
} satisfies Record<string, Words>;
