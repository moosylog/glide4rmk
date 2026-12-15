import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { KeyboardModel } from "../model/keyboard";
import { KeyboardCanvas } from "./KeyboardCanvas";

const model: KeyboardModel = {
  name: "Pointing test",
  variantIndex: 0,
  bounds: { minX: 0, minY: 0, maxX: 3, maxY: 3 },
  keys: [],
  encoders: [],
  pointingDevices: [
    { id: 0, label: "Left touchpad", x: 1.5, y: 1.5, radius: 1 },
  ],
  zones: [],
  topologyRevision: 1,
};

describe("KeyboardCanvas pointing devices", () => {
  it("renders an editable touchpad as GLIDE does: its name, what it does and click to configure", () => {
    const markup = renderToStaticMarkup(
      <KeyboardCanvas
        model={model}
        decorFor={() => ({})}
        pointingDeviceDecorFor={() => ({ summary: "Scrolls · slow", hint: "click to configure", selected: true })}
        onPointingDeviceActivate={() => {}}
      />,
    );

    expect(markup).toContain('data-pointing-device-id="0"');
    expect(markup).toContain('role="button"');
    expect(markup).toContain('aria-label="Edit Left touchpad"');
    expect(markup).toContain(">Left touchpad<");
    expect(markup).toContain("Scrolls · slow");
    expect(markup).toContain("click to configure");
  });

  it("draws only the devices it is given", () => {
    const markup = renderToStaticMarkup(<KeyboardCanvas model={model} decorFor={() => ({})} pointingDevices={[]} />);
    expect(markup).not.toContain("data-pointing-device-id");
  });

  it("does not advertise editing without an activation handler", () => {
    const markup = renderToStaticMarkup(
      <KeyboardCanvas model={model} decorFor={() => ({})} />,
    );

    expect(markup).not.toContain('role="button"');
    expect(markup).not.toContain(">Edit<");
  });
});
