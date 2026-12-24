import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ReconnectStatus } from "./ReconnectStatus";

const show = (attempt: { attempt: number; total: number } | null, error: string | null, choose = false) =>
  renderToStaticMarkup(
    <ReconnectStatus attempt={attempt} failure={error === null ? null : { error, choose }} onCancel={() => {}} onDismiss={() => {}} />,
  );

describe("reconnect status", () => {
  it("can be canceled while it runs, and says why it failed", () => {
    expect(show({ attempt: 2, total: 5 }, null)).toContain("Cancel");
    expect(show(null, "The keyboard did not open")).toContain("The keyboard did not open");
    expect(show(null, null)).toBe("");
    // The line for another keyboard only where Reconnect opens the chooser.
    expect(show(null, "Gone")).not.toContain("another keyboard");
    expect(show(null, "Gone", true)).toContain("Plugged in another keyboard?");
  });
});
