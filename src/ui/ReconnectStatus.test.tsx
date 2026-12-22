import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ReconnectStatus } from "./ReconnectStatus";

const show = (attempt: { attempt: number; total: number } | null, error: string | null) =>
  renderToStaticMarkup(<ReconnectStatus attempt={attempt} error={error} onCancel={() => {}} onDismiss={() => {}} />);

describe("reconnect status", () => {
  it("can be canceled while it runs, and says why it failed", () => {
    expect(show({ attempt: 2, total: 5 }, null)).toContain("Cancel");
    expect(show(null, "The keyboard did not open")).toContain("The keyboard did not open");
    expect(show(null, null)).toBe("");
  });
});
