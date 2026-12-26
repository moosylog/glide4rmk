import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { SessionProvider } from "../session/types";
import { ConnectScreen } from "./ConnectScreen";

const provider = (kind: string, title: string, available: boolean) =>
  ({ kind, title, description: `${title} description`, available: () => available }) as unknown as SessionProvider;

function screen(providers: SessionProvider[] | null) {
  return renderToStaticMarkup(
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
}

describe("connect screen", () => {
  it("starts with one Connect keyboard card in plain words, before working on a file", () => {
    const html = screen([provider("native", "USB (native)", false), provider("webhid", "USB (WebHID)", true), provider("webserial", "USB (Web Serial)", true)]);
    expect(html).toContain("Connect keyboard");
    expect(html).toContain("More ways to connect");
    expect(html.indexOf("Connect keyboard")).toBeLessThan(html.indexOf("Or work on a file"));
    // Only the subtitle and the cable's firmware name Rynk. The browser's own names are not what a first visit reads, and the rest waits under More.
    expect(html).toContain("RMK Rynk Editor");
    expect(html).toContain("USB cable. Needs RMK Rynk firmware.");
    expect(html.replace("RMK Rynk Editor", "").replace("Needs RMK Rynk firmware", "")).not.toMatch(/WebHID|Web Serial|Rynk|desktop app/);
  });

  it("says, when nothing connects first, what each way needs", () => {
    const html = screen([provider("native", "USB (native)", false), provider("webhid", "USB (WebHID)", false)]);
    expect(html).toContain("USB cable needs Chrome or Edge on a computer");
  });

  it("says what to do when nothing can reach a keyboard", () => {
    const html = screen([provider("webhid", "USB (WebHID)", false)]);
    expect(html).toContain("This browser cannot reach a keyboard");
    expect(html).toContain("New Glove80 layout");
  });

  it("offers a new layout for every board whose files open here, and one Open for a file or a link", () => {
    const html = screen([]);
    expect(html).toContain("Choose a file, or drop it here");
    expect(html).toContain("Or paste a link");
    expect(html).toContain("New Glove80 layout");
    expect(html).toContain("New Go60 layout");
  });

  it("offers to try the app with an example layout", () => {
    expect(screen([])).toContain("Try without a keyboard");
  });
});
