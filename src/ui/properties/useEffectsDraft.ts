// The firmware's effects as the screens pick them: the effect, the overlay
// effect (where the firmware has a second slot), palette, value and speed, and
// each running effect's own parameters. A pick is stored at once with
// io.setExtensionState, to the draft or in Live to the keyboard (ADR 0103); a
// slider only shows what it is dragged to and is stored when it is let go.
// Effects are on while their value is above zero: that is what the firmware's
// RGB toggle flips. For the Lights panel's Effects tab.
// Names and ranges all come from the connected firmware.

import { useEffect, useMemo, useRef, useState } from "react";
import type { LightingExtensionParam, LightingExtensionState } from "../../model/lighting-types";
import type { ExtensionParamWrite } from "../../workbench";
import { paramEffects } from "../../workbench";
import { useBusy, useWorkbench } from "../shared/state";
import { effectLabel } from "../lighting/effectLabel";
import { useTerms } from "../shared/terms";
import { SETTING_KEYS, readSetting, writeSetting } from "../shared/settings";
import { extensionLayersOf, extensionOf, extensionParamsOf } from "../../workbench/wanted";

/** One effect's parameters as the screens show them. */
export interface ParamBlock {
  effect: number;
  items: LightingExtensionParam[];
  values: number[];
}

/** The value effects come back on at when nothing earlier is known. */
const ON_VALUE = 128;

/** Keeps the brightness effects had before they go off, so turning them on brings it back. */
export function rememberEffectsOn(serial: string, value: number): void {
  if (value > 0) writeSetting(SETTING_KEYS.effectsOnValue(serial), String(value));
}

export function useEffectsDraft() {
  const { bundle, state, io } = useWorkbench();
  const { lightingBusy, lightingError } = useBusy();
  const term = useTerms();
  const extension = extensionOf(state);
  const extensionLayers = extensionLayersOf(state);

  const device = useMemo<LightingExtensionState | null>(() => (extension ? { ...extension.state } : null), [extension]);
  const overlayDraft = extensionLayers?.overlay;
  /** What a slider being dragged shows, before it is let go. */
  const [sliding, setSliding] = useState<{ state?: LightingExtensionState; param?: ExtensionParamWrite } | null>(null);
  const draft = sliding?.state ?? device;
  // The brightness to turn effects back on at: the last one the keyboard had
  // above zero, kept in the browser so it outlives this window (the keyboard
  // stores the 0 while they are off).
  const onKey = SETTING_KEYS.effectsOnValue(bundle.info.serial_number);
  const lastOn = useRef(Math.min(255, Number(readSetting(onKey))) || ON_VALUE);
  const applied = device?.value ?? 0;
  useEffect(() => {
    if (applied > 0 && applied !== lastOn.current) {
      lastOn.current = applied;
      rememberEffectsOn(bundle.info.serial_number, applied);
    }
  }, [applied, bundle.info.serial_number]);

  const effect = device?.effect ?? null;
  const overlay = extensionLayers === null ? undefined : overlayDraft;
  const running = useMemo(() => (effect === null ? [] : paramEffects(effect, overlay)), [effect, overlay]);
  const loadParams = io.loadExtensionParams;
  useEffect(() => {
    for (const each of running) loadParams(each);
  }, [running, loadParams]);

  const store = extensionParamsOf(state);
  // One block per running effect, where the keyboard advertised parameters.
  const blocks: ParamBlock[] = running.flatMap((each) => {
    const items = store[each];
    if (items === undefined || items.length === 0) return [];
    const dragged = sliding?.param?.effect === each ? sliding.param : undefined;
    return [{ effect: each, items, values: items.map((param, index) => (dragged?.index === index ? dragged.value : param.value)) }];
  });
  const effects = bundle.extensionEffectNames;

  /** `second` null empties the second slot; left out, it stays as it is. */
  const commit = (next: LightingExtensionState | null, params: ExtensionParamWrite[] = [], second: number | null | undefined = overlayDraft) => {
    setSliding(null);
    if (next) void io.setExtensionState({ ...next }, params, second ?? undefined);
  };

  /** A card of the first slot, or None (undefined). The chosen one again is
   *  None too. The firmware always has a first effect, so emptying it moves the
   *  second one down, or switches the effects off where there is none. */
  const pickEffect = (picked: number | undefined) => {
    if (!device) return;
    const on = device.value > 0;
    if (picked !== undefined && !(on && picked === device.effect)) commit({ ...device, effect: picked, value: on ? device.value : lastOn.current });
    else if (!on) return;
    else if (overlayDraft !== undefined) commit({ ...device, effect: overlayDraft }, [], null);
    else commit({ ...device, value: 0 });
  };

  return {
    /** Null when the firmware has no effects. */
    draft,
    /** A pick: stored at once. */
    setDraft: (next: LightingExtensionState) => commit(next),
    /** A slider on its way: shown, not stored. */
    slide: (next: LightingExtensionState) => setSliding({ state: next }),
    overlayDraft,
    pickEffect,
    /** A card of the second slot, or None; the chosen one again is None too.
     *  While the effects are off a card switches them on. */
    pickSecond(second: number | undefined) {
      if (device && second !== undefined && device.value === 0) commit({ ...device, value: lastOn.current }, [], second);
      else commit(device, [], second === overlayDraft ? null : (second ?? null));
    },
    hasOverlaySlot: extensionLayers !== null,
    blocks,
    effects,
    palettes: bundle.extensionPaletteNames,
    effectName: (index: number | undefined) => (index === undefined ? "None" : effectLabel(term, effects[index] ?? `Effect ${index}`)),
    /** Effects render while their value is above zero. */
    on: (draft?.value ?? 0) > 0,
    setOn(on: boolean) {
      if (device) commit({ ...device, value: on ? lastOn.current : 0 });
    },
    slideParam: (of: number, index: number, value: number) => setSliding({ param: { effect: of, index, value } }),
    setParam: (of: number, index: number, value: number) => commit(device, [{ effect: of, index, value }]),
    defaults: (block: ParamBlock) =>
      commit(
        device,
        block.items.flatMap((param, index) => (param.value === param.default ? [] : [{ effect: block.effect, index, value: param.default }])),
      ),
    /** What a slider being dragged shows, for the board; nothing otherwise. */
    sliding: sliding !== null,
    busy: lightingBusy,
    error: lightingError,
  };
}

export type EffectsDraft = ReturnType<typeof useEffectsDraft>;
