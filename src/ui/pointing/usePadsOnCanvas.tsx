// The touchpads' part of the keymap's canvas (ui/shared/canvas/part.ts): drawn where the board's profile places
// them, only where capabilities say the keyboard has pointing (never on a
// board or file without it); each shows what it does on the open layer, as
// GLIDE does (PadLegend.tsx), and opens its window when clicked (TouchpadWindow.tsx).
// A fitted module is the device its firmware drives it as (ADR 0081); one it
// does not drive is not drawn (ADR 0083).

import { useMemo } from "react";
import { drawnAddOns, fittedAddOns } from "../../model/boards/add-ons";
import { pointingDeviceChanged, pointingModeKind, pointingModeOn } from "../../model/pointing";
import { pointingKeys, pointingTapButton } from "../../model/pointing-settings";
import type { PointingDeviceDecor } from "../shared/canvas/decor";
import type { CanvasPart } from "../shared/canvas/part";
import { savedWant } from "../shared/saved-file";
import { useWorkbench } from "../shared/state";
import { useCapabilities } from "../shared/use-capabilities";
import { useWorkbenchStore } from "../shared/workbench-store";
import { usePadWords } from "./padWords";
import { openTouchpad, useOpenTouchpad } from "./touchpadWindow";
import { TouchpadWindow } from "./TouchpadWindow";

/** What this keyboard's drawn pads are called ("touchpad"), for the how-to
 *  hints; null where none is drawn, so no hint names one. */
export function usePadNoun(): string | null {
  const { bundle, state } = useWorkbench();
  const pointing = useCapabilities().has("pointing");
  const places = bundle.boardProfile?.addOns ?? [];
  const drawn = pointing && (bundle.model.pointingDevices.length > 0 || drawnAddOns(places, state.notes.modules, pointing).length > 0);
  return drawn ? (fittedAddOns(places, state.notes.modules)[0]?.noun ?? null) : null;
}

export function usePadsOnCanvas(): CanvasPart {
  const { bundle, state } = useWorkbench();
  const pointing = useCapabilities().has("pointing");
  const open = useOpenTouchpad();
  const { term, summary, word } = usePadWords();
  const config = state.want.pointing;
  // As the keys (ADR 0104): marked against the file as last saved, or the keyboard.
  const written = (useWorkbenchStore(savedWant) ?? state.base).pointing;
  const hint = term("pad.configure");
  // The touchpad modules this layout fits, where the board's profile places them (ADR 0028).
  const addOns = useMemo(() => drawnAddOns(bundle.boardProfile?.addOns ?? [], state.notes.modules, pointing), [bundle.boardProfile, state.notes.modules, pointing]);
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
    devices: {
      pointingDevices: pointing ? bundle.model.pointingDevices : [],
      pointingDeviceDecorFor: decorFor,
      onPointingDeviceActivate: (device) => openTouchpad(device.id),
      addOns,
      addOnDecorFor: (addOn) => decorFor({ id: addOn.deviceId }),
      onAddOnActivate: (addOn) => openTouchpad(addOn.deviceId),
    },
    window: <TouchpadWindow />,
  };
}
