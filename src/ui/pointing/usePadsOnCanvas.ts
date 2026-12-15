// The touchpads on the keymap's canvas: drawn where the board's profile places
// them, only where capabilities say the keyboard has pointing (never on a
// board or file without it); each says what it does on the open layer and
// opens its window when clicked (TouchpadWindow.tsx).

import type { PointingDeviceView } from "../../model/keyboard";
import { pointingDeviceChanged, pointingModeOn } from "../../model/pointing";
import type { PointingDeviceDecor } from "../canvas/decor";
import { useWorkbench } from "../state";
import { useCapabilities } from "../use-capabilities";
import { usePadWords } from "./padWords";
import { openTouchpad, useOpenTouchpad } from "./touchpadWindow";

export function usePadsOnCanvas(): {
  devices: readonly PointingDeviceView[];
  decorFor: (device: PointingDeviceView) => PointingDeviceDecor;
  onActivate: (device: PointingDeviceView) => void;
} {
  const { bundle, state } = useWorkbench();
  const capabilities = useCapabilities();
  const open = useOpenTouchpad();
  const { term, summary } = usePadWords();
  const config = state.want.pointing;
  return {
    devices: capabilities.has("pointing") ? bundle.model.pointingDevices : [],
    decorFor: (device) => {
      const mode = config ? pointingModeOn(config, device.id, state.uiLayer) : undefined;
      return {
        selected: open === device.id,
        staged: pointingDeviceChanged(state.base.pointing, config, device.id),
        summary: mode ? summary(mode) : term("pad.unread"),
        hint: term("pad.configure"),
      };
    },
    onActivate: (device) => openTouchpad(device.id),
  };
}
