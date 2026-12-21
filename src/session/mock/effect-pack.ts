// The effect pack of the MoErgo firmware: PaletteFX effects with its palettes
// (display names from rmk-palettefx/palettes/*.toml), the same build on every
// MoErgo board. A simulated board advertises it as its extension band.

import type { BoardSpec } from "./spec";

export const PALETTEFX_PACK: NonNullable<BoardSpec["extensionEffects"]> = {
  effects: [
    "Gradient",
    "Flow",
    "Vortex",
    "Sparkle",
    "Ripple",
    "Rain",
    "Reactive",
    "Crosshair",
    "Tracer",
    "Keyfall",
    "Shockwave",
    "Comet",
    "Custom",
  ],
  programs: true,
  palettes: [
    "Afterburn",
    "Amber",
    "Bad Wolf",
    "Carnival",
    "Classic",
    "Dracula",
    "Groovy",
    "Not Pink",
    "Phosphor",
    "Polarized",
    "Rose Gold",
    "Sport",
    "Synthwave",
    "Thermal",
    "Viridis",
    "Watermelon",
  ],
  initial: { effect: 5, palette: 0, value: 128, speed: 128 },
  overlay: 6,
  // Only some effects declare parameters, and the names/bounds are the
  // firmware's to choose — the UI renders whatever is advertised here.
  params: {
    5: [
      { name: "Drops", min: 1, max: 32, default: 6 },
      { name: "Spawn x10ms", min: 1, max: 255, default: 30 },
      { name: "Trail", min: 16, max: 255, default: 128 },
      { name: "Width", min: 4, max: 64, default: 14 },
      { name: "Rain hue", min: 0, max: 255, default: 172 },
    ],
    7: [
      { name: "Motion", min: 0, max: 3, default: 0 },
      { name: "Duration x10ms", min: 4, max: 255, default: 16 },
      { name: "Arm width", min: 0, max: 48, default: 8 },
      { name: "Pulse width", min: 4, max: 192, default: 56 },
      { name: "Crosses", min: 1, max: 16, default: 4 },
      { name: "Arm hue", min: 0, max: 255, default: 172 },
      { name: "Key hue", min: 0, max: 255, default: 16 },
    ],
    9: [{ name: "Gravity", min: 0, max: 3, default: 0 }],
    11: [
      { name: "Lag x10ms", min: 4, max: 120, default: 32 },
      { name: "Distance pace", min: 0, max: 255, default: 200 },
      { name: "Momentum", min: 0, max: 255, default: 168 },
      { name: "Trail x10ms", min: 0, max: 80, default: 20 },
      { name: "Head size", min: 4, max: 40, default: 14 },
      { name: "Linger x10ms", min: 4, max: 255, default: 80 },
    ],
  },
};
