// The features' parts of the keymap's canvas (ui/shared/canvas/part.ts) as one. The
// order of the list decides, and KeymapCenter.tsx writes it once: a later look
// goes over an earlier one, menu entries and bars follow each other, and of a
// decoration, a message or a board the first is the one shown. Presses have an
// order of their own (canvasPresses.ts).

import { Children } from "react";
import type { KeyAction } from "../../model/action-types";
import type { KeyDecoration } from "../../model/decorations";
import type { KeyView } from "../../model/keyboard";
import type { KeyDecor } from "../shared/canvas/decor";
import type { CanvasPart, PartBoard, PartDevices } from "../shared/canvas/part";
import type { MenuEntry } from "../shared/RowMenu";

export function combineParts(parts: readonly CanvasPart[]) {
  return {
    decoration: (key: KeyView): KeyDecoration | undefined => parts.map((part) => part.decoration?.(key)).find(Boolean),
    /** A key is marked as not sent when any part marks it. */
    look(key: KeyView, action: KeyAction | undefined): Partial<KeyDecor> {
      const looks = parts.map((part) => part.look?.(key, action) ?? {});
      return Object.assign({}, ...looks, { staged: looks.some(({ staged }) => staged) });
    },
    menu: (key: KeyView, close: () => void): MenuEntry[] => parts.flatMap((part) => part.menu?.(key, close) ?? []),
    shortcuts: parts.flatMap(({ shortcuts }) => shortcuts ?? []),
    bars: Children.toArray(parts.map(({ bar }) => bar)),
    message: parts.map(({ message }) => message).find(Boolean) ?? null,
    board: parts.reduce<PartBoard | null>((first, { board }) => first ?? board ?? null, null),
    devices: Object.assign({}, ...parts.map(({ devices }) => devices)) as PartDevices,
    windows: Children.toArray(parts.map(({ window }) => window)),
  };
}
