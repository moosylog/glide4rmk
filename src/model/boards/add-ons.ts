// A keyboard's add-ons (ADR 0028), as GLIDE has them (docs/specs/keyboards.md
// in glide-src): the places a board has for one, each with what kind it is and
// either the one built in or the module a layout turns on. A layout keeps the
// modules it turns on as MoErgo names them (`lh-cirque`, `rh-cirque`; a family
// name, `cirque`, turns on every module of it). Screens and Flows ask here,
// never by keyboard name. Pure.

export type AddOnKind = "pointing";

export interface AddOnPlace {
  id: string;
  label: string;
  kind: AddOnKind;
  side: "left" | "right";
  /** What it is called: "touchpad". */
  noun: string;
  /** Built into every board of this kind. */
  builtIn?: true;
  /** Else the module a layout turns on for it. */
  module?: string;
  /** Where a module is drawn when fitted: its centre and radius in key units,
   *  as the board's keys are. A built-in one is drawn by the board's own
   *  pointing devices, which carry the firmware's device ids. */
  at?: { x: number; y: number; radius: number };
  /** The pointing device the board's RMK build drives this place as, where it
   *  does (ADR 0081). None: the build has no driver for it, so the place is
   *  neither offered nor drawn, and a layout only keeps it (ADR 0083). */
  deviceId?: number;
}

/** The Glove80's touchpad modules: MoErgo's Cirque, turned on per side. Their
 *  places are GLIDE's (boards/glove80.json in glide-src, the "Glove80 with
 *  touchpads" variant, measured from MoErgo's Layout Editor): a round pad of two
 *  key units at x 6.2 and 9.7, y 2.8, given here by its centre. No device id:
 *  the Glove80's RMK build (moergo-rmk, crates/glove80-rmk) has no touchpad
 *  driver yet. */
export const GLOVE80_ADD_ONS: readonly AddOnPlace[] = [
  { id: "left-touchpad", label: "Left touchpad", kind: "pointing", side: "left", noun: "touchpad", module: "lh-cirque", at: { x: 7.2, y: 3.8, radius: 1 } },
  { id: "right-touchpad", label: "Right touchpad", kind: "pointing", side: "right", noun: "touchpad", module: "rh-cirque", at: { x: 10.7, y: 3.8, radius: 1 } },
];

/** The Go60's touchpads are built in; its RMK build (moergo-rmk, crates/go60-rmk,
 *  src/trackpad.rs) drives them as pointing devices 0 and 1. */
export const GO60_ADD_ONS: readonly AddOnPlace[] = [
  { id: "left-touchpad", label: "Left touchpad", kind: "pointing", side: "left", noun: "touchpad", builtIn: true, deviceId: 0 },
  { id: "right-touchpad", label: "Right touchpad", kind: "pointing", side: "right", noun: "touchpad", builtIn: true, deviceId: 1 },
];

/** A module's family: `lh-cirque` → `cirque`. */
const familyOf = (module: string) => module.replace(/^[lr]h-/, "");

/** Whether a layout's modules fit this place: built in, its module on, or its family on. */
export function isFitted(place: AddOnPlace, modules: readonly string[]): boolean {
  if (place.builtIn) return true;
  return place.module !== undefined && (modules.includes(place.module) || modules.includes(familyOf(place.module)));
}

/** The places fitted on a board with these modules on. */
export function fittedAddOns(places: readonly AddOnPlace[], modules: readonly string[]): AddOnPlace[] {
  return places.filter((place) => isFitted(place, modules));
}

/** The places offered on this keyboard (ADR 0083): those the board's build
 *  drives, where the keyboard has pointing (every add-on is a pointing one). */
export function offeredAddOns(places: readonly AddOnPlace[], pointing: boolean): (AddOnPlace & { deviceId: number })[] {
  return pointing ? places.filter((place): place is AddOnPlace & { deviceId: number } => place.deviceId !== undefined) : [];
}

/** A fitted module drawn on the board: its place, where it sits and what it is called. */
export interface DrawnAddOn {
  id: string;
  label: string;
  x: number;
  y: number;
  radius: number;
  /** The pointing device the firmware drives it as. */
  deviceId: number;
}

/** The offered, fitted modules that have a place on the board to be drawn at. */
export function drawnAddOns(places: readonly AddOnPlace[], modules: readonly string[], pointing: boolean): DrawnAddOn[] {
  return offeredAddOns(places, pointing).flatMap((place) => (place.at && !place.builtIn && isFitted(place, modules) ? [{ id: place.id, label: place.label, ...place.at, deviceId: place.deviceId }] : []));
}

/** The kinds of add-on fitted: what a Flow reads as the board's extras. */
export function addOnKinds(places: readonly AddOnPlace[], modules: readonly string[]): AddOnKind[] {
  return [...new Set(fittedAddOns(places, modules).map(({ kind }) => kind))];
}

/** The modules with one place's module turned on or off, in the board's order
 *  (modules it does not know last, kept). A family name that covered it is
 *  spelled out per side, so the other side keeps its state. */
export function withPlace(places: readonly AddOnPlace[], modules: readonly string[], place: AddOnPlace, on: boolean): string[] {
  if (!place.module) return [...modules];
  const family = familyOf(place.module);
  const covered = modules.includes(family)
    ? places.flatMap((other) => (other.module && familyOf(other.module) === family ? [other.module] : []))
    : [];
  const rest = [...modules.filter((module) => module !== family), ...covered].filter((module) => module !== place.module);
  const next = on ? [...rest, place.module] : rest;
  // In the board's order, each once.
  const order = places.flatMap((other) => (other.module ? [other.module] : []));
  const rank = (module: string) => (order.includes(module) ? order.indexOf(module) : order.length);
  return [...new Set(next)].sort((a, b) => rank(a) - rank(b));
}

/** MoErgo's `hardware_modules`: "lh-cirque,rh-cirque" → ["lh-cirque", "rh-cirque"]. */
export function readModules(text: unknown): string[] {
  return typeof text === "string" ? text.split(",").map((module) => module.trim()).filter(Boolean) : [];
}

export const writeModules = (modules: readonly string[]): string => modules.join(",");
