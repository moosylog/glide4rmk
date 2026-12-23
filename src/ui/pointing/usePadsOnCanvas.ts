// The touchpads on the keymap's canvas: drawn where the board's profile places
// them, only where capabilities say the keyboard has pointing (never on a
// board or file without it); each shows what it does on the open layer, as
// GLIDE does (PadLegend.tsx), and opens its window when clicked (TouchpadWindow.tsx).
// A fitted module is the device its firmware drives it as (ADR 0081); one it
// does not drive is not drawn (ADR 0083).

import type { DrawnAddOn } from "../../model/boards/add-ons";
import type { PointingDeviceView } from "../../model/keyboard";
import { pointingDeviceChanged, pointingModeKind, pointingModeOn } from "../../model/pointing";
import { pointingKeys, pointingTapButton } from "../../model/pointing-settings";
import type { PointingDeviceDecor } from "../canvas/decor";
import { savedWant } from "../saved-file";
import { useWorkbench } from "../state";
import { useCapabilities } from "../use-capabilities";
import { useWorkbenchStore } from "../workbench-store";
import { usePadWords } from "./padWords";
import { openTouchpad, useOpenTouchpad } from "./touchpadWindow";

export function usePadsOnCanvas(): {
  devices: readonly PointingDeviceView[];
  decorFor: (device: PointingDeviceView) => PointingDeviceDecor;
  onActivate: (device: PointingDeviceView) => void;
  addOnDecorFor: (addOn: DrawnAddOn) => PointingDeviceDecor;
  onAddOnActivate: (addOn: DrawnAddOn) => void;
} {
  const { bundle, state } = useWorkbench();
  const capabilities = useCapabilities();
  const open = useOpenTouchpad();
  const { term, summary, word } = usePadWords();
  const config = state.want.pointing;
  // As the keys (ADR 0104): marked against the file as last saved, or the keyboard.
  const written = (useWorkbenchStore(savedWant) ?? state.base).pointing;
  const hint = term("pad.configure");
  const decorFor = (device: { id: number }): PointingDeviceDecor => {
    const mode = config ? pointingModeOn(config, device.id, state.view.uiLayer) : undefined;
    return {
      selected: open === device.id,
      staged: pointingDeviceChanged(written, config, device.id),
      legend: mode
        ? { kind: pointingModeKind(mode), word: word(pointingModeKind(mode)), button: pointingTapButton(mode), keys: pointingKeys(mode).length > 0, summary: summary(mode), hint }
        : { kind: null, word: term("pad.unread"), button: null, keys: false, summary: term("pad.unread"), hint },
    };
  };
  return {
    devices: capabilities.has("pointing") ? bundle.model.pointingDevices : [],
    decorFor,
    onActivate: (device) => openTouchpad(device.id),
    addOnDecorFor: (addOn) => decorFor({ id: addOn.deviceId }),
    onAddOnActivate: (addOn) => openTouchpad(addOn.deviceId),
  };
}
