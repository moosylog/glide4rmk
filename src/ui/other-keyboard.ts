// The question when a reconnect finds another keyboard than the one that
// dropped (ADR 0110). Its draft stays kept under its own serial number.

import { askConfirm } from "./shared/messages/store";

export function askOtherKeyboard(name: string | undefined, keepEditing: string): Promise<boolean> {
  return askConfirm({
    title: "This is a different keyboard",
    body: `${name || "It"} has another serial number. Unsent changes stay with your previous keyboard.`,
    confirmLabel: "Open it",
    cancelLabel: keepEditing,
  });
}
