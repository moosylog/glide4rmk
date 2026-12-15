// The touchpads on the keymap's canvas: drawn where the board's profile places
// them, only where capabilities say the keyboard has pointing (never on a
// board or file without it); each shows what it does on the open layer, as
// GLIDE does (PadLegend.tsx), and opens its window when clicked (TouchpadWindow.tsx).

import type { PointingDeviceView } from "../../model/keyboard";
import { pointingDeviceChanged, pointingModeKind, pointingModeOn } from "../../model/pointing";
import { pointingKeys, pointingTapButton } from "../../model/pointing-settings";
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
  const { term, summary, word } = usePadWords();
  const config = state.want.pointing;
  return {
    devices: capabilities.has("pointing") ? bundle.model.pointingDevices : [],
    decorFor: (device) => {
      const mode = config ? pointingModeOn(config, device.id, state.uiLayer) : undefined;
      const hint = term("pad.configure");
      return {
        selected: open === device.id,
        staged: pointingDeviceChanged(state.base.pointing, config, device.id),
        legend: mode
          ? { kind: pointingModeKind(mode), word: word(pointingModeKind(mode)), button: pointingTapButton(mode), keys: pointingKeys(mode).length > 0, summary: summary(mode), hint }
          : { kind: null, word: term("pad.unread"), button: null, keys: false, summary: term("pad.unread"), hint },
      };
    },
    onActivate: (device) => openTouchpad(device.id),
  };
}
