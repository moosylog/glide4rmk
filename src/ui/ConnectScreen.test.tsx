// @vitest-environment happy-dom
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { SessionProvider } from "../session/types";
import { speak, VOICES } from "../test/voices";
import { ConnectScreen } from "./ConnectScreen";
import { termFor } from "./shared/terms";

const provider = (kind: string, title: string, available: boolean) =>
  ({ kind, title, description: `${title} description`, available: () => available }) as unknown as SessionProvider;

function screen(providers: SessionProvider[] | null) {
  const page = document.createElement("div");
  page.innerHTML = renderToStaticMarkup(
    <ConnectScreen
      providers={providers}
      attempt={null}
      notice={null}
      offlineBusy={false}
      onConnect={() => {}}
      onOpenFile={async () => null}
      onNewFile={() => {}}
    />,
  );
  return page;
}

const cards = (page: Element) => [...page.querySelectorAll("[data-card]")];
const titles = (page: Element) => cards(page).map((card) => card.querySelector("button .text-title")?.textContent);
const accented = (page: Element) => cards(page).map((card) => card.hasAttribute("data-accent"));

const WORKING = [provider("native", "USB (native)", false), provider("webhid", "USB (WebHID)", true), provider("webserial", "USB (Web Serial)", true)];

describe("start screen", () => {
  it("shows Connect, Open and New in that order, with only Connect accented", () => {
    const page = screen(WORKING);
    expect(titles(page)).toEqual(["Connect keyboard", "Open a layout", "New layout"]);
    expect(accented(page)).toEqual([true, false, false]);
    expect(page.textContent).toContain("USB cable. Needs RMK Rynk firmware.");
    expect(page.textContent).toContain("More ways to connect");
    // Only the cable's firmware names Rynk. The browser's own names are not what a first visit reads.
    expect(page.textContent!.replace("Needs RMK Rynk firmware", "")).not.toMatch(/WebHID|Web Serial|Rynk|desktop app/);
  });

  it("disables Connect and accents Open where no way of connecting works", () => {
    const page = screen([provider("native", "USB (native)", false), provider("webhid", "USB (WebHID)", false)]);
    expect(accented(page)).toEqual([false, true, false]);
    expect(cards(page)[0].querySelector("button")!.disabled).toBe(true);
    expect(page.textContent).toContain("This browser cannot reach a keyboard. Open it in Chrome or Edge on a computer.");
    expect(page.textContent).toContain("USB cable needs Chrome or Edge on a computer");
  });

  it("accents nothing while the ways of connecting load", () => {
    const page = screen(null);
    expect(accented(page)).toEqual([false, false, false]);
    expect(cards(page)[0].textContent).toBe("Connect keyboardLoading…");
  });

  it("has no Open button while the link field is empty, and links the videos", () => {
    const page = screen(WORKING);
    expect(page.querySelector('button[type="submit"]')).toBeNull();
    expect(page.querySelector("input[type=url]")!.getAttribute("placeholder")).toBe("Or paste a link");
    const link = page.querySelector("a")!;
    expect(link.getAttribute("aria-label")).toBe("How-to videos (opens in a new tab)");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
    expect(link.getAttribute("target")).toBe("_blank");
  });

  it.each(VOICES)("shows the badge and the card words in the %s voice", (voice) => {
    speak(voice);
    const text = screen(WORKING).textContent!;
    for (const id of ["connect.badge", "connect.keyboard", "open.titleOpen", "open.choose", "connect.new", "connect.newHint", "connect.credit"] as const) {
      expect(text).toContain(termFor(id, voice));
    }
  });

  it("is titled GLIDE · RMK", async () => {
    const { readFileSync } = await import("node:fs");
    expect(readFileSync("index.html", "utf8")).toContain("<title>GLIDE · RMK</title>");
  });
});
