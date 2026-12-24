// Each status card's line icon.

import type { ReactNode } from "react";
import { cardKind, type CardId } from "../../../model/lighting/status-match";
import {
  BatteryIcon,
  BluetoothIcon,
  CapsLockIcon,
  LayersIcon,
  LightingIcon,
  NumLockIcon,
  PowerIcon,
  ScrollLockIcon,
  ShieldIcon,
  UsbIcon,
} from "../../shared/icons";

const ICONS: Record<string, (props: { size?: number }) => ReactNode> = {
  caps_lock: CapsLockIcon,
  num_lock: NumLockIcon,
  scroll_lock: ScrollLockIcon,
  battery: BatteryIcon,
  bluetooth: BluetoothIcon,
  usb: UsbIcon,
  effects: LightingIcon,
  policy: PowerIcon,
  maintenance: ShieldIcon,
  layer: LayersIcon,
};

export function CardIcon({ card }: { card: CardId }) {
  const Icon = ICONS[cardKind(card)];
  return <Icon size={14} />;
}
