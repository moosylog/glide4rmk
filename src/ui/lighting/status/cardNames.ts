// The status cards' names.

import { cardKind, cardNumber, type CardId } from "../../../model/lighting/status-match";
import type { useTerms } from "../../shared/terms";

export const LOCK_CARDS: readonly CardId[] = ["caps_lock", "num_lock", "scroll_lock"];

export function cardName(card: CardId, term: ReturnType<typeof useTerms>, split: boolean, layerName: (layer: number) => string): string {
  const kind = cardKind(card);
  if (kind === "caps_lock") return "Caps Lock";
  if (kind === "num_lock") return "Num Lock";
  if (kind === "scroll_lock") return "Scroll Lock";
  if (kind === "battery") return !split ? term("device.battery") : term(cardNumber(card) === 0 ? "status.leftHalf" : "status.rightHalf");
  if (kind === "bluetooth") return `${term("ble.name")} ${cardNumber(card) + 1}`;
  if (kind === "usb") return "USB";
  if (kind === "effects") return term("keyLight.showsEffects");
  if (kind === "policy") return term("keyLight.showsPolicy");
  if (kind === "maintenance") return term("status.maintenance");
  return layerName(cardNumber(card));
}
