// The touchpad window when the keyboard's pointing settings could not be read,
// or the firmware has none: it says which, and offers the read again only when
// a read failed.

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { addPointingDevice, defaultPointingMode, updatePointingDeviceMode } from "../../model/pointing";
import { speak, VOICES } from "../../test/voices";
import { testWorkbench, type DeepPartial } from "../../test/workbench";
import type { WorkbenchState } from "../../workbench";
import { WorkbenchContext } from "../shared/state";
import { termFor } from "../shared/terms";
import { TouchpadWindow } from "./TouchpadWindow";
import { openTouchpad } from "./touchpadWindow";

function markup(state: DeepPartial<WorkbenchState>): string {
  openTouchpad(0);
  const value = testWorkbench({
    bundle: { model: { pointingDevices: [{ id: 0, label: "Left touchpad" }] } },
    state: { view: { uiLayer: 0 }, link: { busy: { pointingBusy: false, pointingError: null } }, ...state },
    dispatch: () => {},
    io: { reloadPointingConfig: async () => ({ ok: true as const }) },
  });
  return renderToStaticMarkup(
    <WorkbenchContext value={value}>
      <TouchpadWindow />
    </WorkbenchContext>,
  );
}

describe("the touchpad window without pointing settings", () => {
  it("reports the read failure and offers to read again", () => {
    const html = markup({ link: { busy: { pointingError: "io error: Other" } } });
    expect(html).toContain("Left touchpad");
    expect(html).toContain("io error: Other");
    expect(html).toContain(termFor("pad.retry", "technical"));
    expect(html).not.toContain(termFor("pad.noConfig", "technical"));
  });

  it("blames the firmware only when the read did not fail", () => {
    const html = markup({});
    expect(html).toContain(termFor("pad.noConfig", "technical"));
    expect(html).not.toContain(termFor("pad.retry", "technical"));
  });
});

describe.each(VOICES)("the touchpad window in the %s voice", (voice) => {
  it("speaks the chosen voice: the rail, the mode's line, the flips", () => {
    speak(voice);
    const pointing = addPointingDevice({ revision: 1, device_count: 0, devices: [], override_count: 0, overrides: [] }, 0);
    const html = markup({ want: { pointing } });
    for (const id of ["pad.defaultAll", "pad.does", "pad.explain.Cursor", "pad.flip.pointer.x", "pad.flip.pointer.y", "pad.exact", "pad.speedKeys", "pad.reset"] as const) {
      expect(html).toContain(termFor(id, voice).replace(/'/g, "&#x27;"));
    }
  });

  it("keeps pointer speed keys out of scroll and key modes", () => {
    speak(voice);
    const config = addPointingDevice({ revision: 1, device_count: 0, devices: [], override_count: 0, overrides: [] }, 0);
    for (const kind of ["Scroll", "Caret", "Keypad"] as const) {
      const pointing = updatePointingDeviceMode(config, 0, defaultPointingMode(kind));
      const html = markup({ want: { pointing } });
      expect(html).toContain(termFor("pad.exact", voice));
      expect(html).not.toContain(termFor("pad.speedKeys", voice));
    }
  });
});
