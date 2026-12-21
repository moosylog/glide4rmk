import type {
  LightingLed,
  LightingMatrixPosition,
  LightingPhysicalKey,
  LightingRoute,
  LightingZone,
  LightingZoneId,
} from "./wire";

/** A fully-assembled lighting topology (all pages, one revision). */
export interface LightingTopology {
  revision: number;
  keys: LightingMatrixPosition[];
  physicalKeys: LightingPhysicalKey[];
  leds: LightingLed[];
  routes: LightingRoute[];
  zones: LightingZone[];
  /** Flat zone-membership table indexed by LightingLed.zone_start/zone_len. */
  zoneMemberships: LightingZoneId[];
}
