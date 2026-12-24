// Lighting's part of the keymap's canvas (ui/canvas/part.ts). With a light tab
// open the board shows that tab's lights: on Effects a press only plays, on
// Status a waiting card takes it, on Colors Select and Paint work on it.

import type { CanvasPart } from "../canvas/part";
import { lockKeyOf } from "../../model/lighting/status-cards";
import { KeyMenuLight } from "../keymap/KeyMenuLight";
import { lightView, useLightView } from "../keymap/lightView";
import { useKeyLights } from "../keymap/useKeyLights";
import { useTerms } from "../terms";
import { LightsBar } from "./LightsBar";
import { LitCanvas } from "./LitCanvas";
import { LitKeysSwitch } from "./LitKeysSwitch";
import { statusStore } from "./status/statusStore";
import { useCanvasLights } from "./useCanvasLights";
import { useLightsBoard } from "./useLightsBoard";

export function useLightsOnCanvas(): CanvasPart {
  const term = useTerms();
  const light = useLightView();
  const { lightsBoard } = useLightsBoard();
  const { shown, unsent, cards } = useCanvasLights(light, lightsBoard);
  const lights = useKeyLights();
  const { brush } = light;

  return {
    look(key, action) {
      const lock = cards && key.ledId !== undefined ? lockKeyOf(action) : null;
      return {
        // A key bound to a lock with no light yet on the layer is outlined as a place for it.
        suggested: lock !== null && !cards!.has(lock),
        staged: key.ledId !== undefined && (unsent?.has(key.ledId) ?? false),
      };
    },
    presses: {
      // On Effects a click is a key press for the effect (LitCanvas), no more.
      inert: lightsBoard && light.tab === "all",
      take: (key) => lightsBoard && light.tab === "status" && statusStore.press(key),
      takeEmpty() {
        // It ends a card's wait for a key, and no more.
        if (statusStore.get().picking) {
          lightView.setSelecting(false);
          statusStore.set({ picking: null });
          return true;
        }
        // Unless a Paint drag starts there, it is the way back to the whole keyboard.
        if (lightsBoard && !brush) {
          lightView.setSelecting(false);
          lightView.setTab("all");
        }
        return false;
      },
      waiting: () => statusStore.get().picking !== null,
      choosing: light.selecting ? "many" : null,
      brush: brush && ((key) => key.ledId !== undefined && lights.paint(brush, key.ledId)),
    },
    menu: (key, close) =>
      lightsBoard && lights.writable && key.ledId !== undefined
        ? [{ heading: term("keyLight.color") }, { key: "light", content: <KeyMenuLight led={key.ledId} lights={lights} onPicked={close} /> }, "-"]
        : [],
    board: shown && {
      draw: (canvas) => <LitCanvas {...canvas} shown={shown} />,
      bar: <LightsBar shown={shown} />,
      tools: <LitKeysSwitch />,
    },
  };
}
