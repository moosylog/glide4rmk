// The keymap's canvas under Lights: the same canvas, handlers and all, with
// each key drawn as the keyboard lights it. A press on a key also plays as a
// key press for the effects that answer typing. Only this redraws per frame.

import { KeyboardCanvas, type KeyboardCanvasProps } from "../shared/KeyboardCanvas";
import type { LightsShown } from "../../workbench/lights-shown";
import { ledCss } from "../../model/lighting/color";
import { PREFERENCES, usePreference } from "../shared/preferences";
import { useBoardLights } from "./useBoardLights";

export function LitCanvas({ shown, decorFor, onKeyPointerDown, onKeyKeyboardActivate, ...canvas }: KeyboardCanvasProps & { shown: LightsShown }) {
  const { colors, hit } = useBoardLights(shown);
  const pale = usePreference(PREFERENCES.litKeys) === "light";
  return (
    <KeyboardCanvas
      {...canvas}
      decorFor={(key) => {
        const color = key.ledId === undefined ? undefined : colors.get(key.ledId);
        return { ...decorFor(key), fill: undefined, fillAnim: undefined, lit: { led: color && ledCss(color), pale } };
      }}
      onKeyPointerDown={(key, event) => {
        if (key.ledId !== undefined) hit(key.ledId);
        onKeyPointerDown?.(key, event);
      }}
      onKeyKeyboardActivate={(key, event) => {
        if (key.ledId !== undefined && event.key === "Enter") hit(key.ledId);
        onKeyKeyboardActivate?.(key, event);
      }}
    />
  );
}
