// The io's lighting: refresh, the lighting state, scenes, the rule table, wake
// layers and the extension effect with its parameters. In Draft the controls
// change what you want (ADR 0018); in Live they are written at once. With
// realtime lighting on, the lights and effects go at once in both (ADR 0019).

import { paramEffects } from "./lighting-drafts";
import { commitValues } from "./apply";
import type { IoContext, WorkbenchIo } from "./io";
import { extensionLayersOf, extensionOf } from "../model/wanted";
import { checkOtherHalf } from "./draft/other-half";

type LightingIo = Pick<
  WorkbenchIo,
  | "refreshLighting"
  | "setLightingState"
  | "setScenePolicy"
  | "setWakeLayers"
  | "setExtensionState"
  | "loadExtensionParams"
  | "checkOtherHalf"
>;

export function lightingIo(context: IoContext): LightingIo {
  const { session, getState, dispatch, features, draft, realtime } = context;

  // Feature detection lives here: firmware predating per-effect parameters
  // rejects the request outright, which is recorded as "no parameters" and
  // renders as no extra controls rather than an error.
  const loadParams = (effect: number) => {
    session.lighting.extensionParams(effect).then(
      (items) => dispatch({ type: "reported", part: { kind: "params", effect, items } }),
      () => dispatch({ type: "reported", part: { kind: "params", effect, items: [] } }),
    );
  };

  return {
    checkOtherHalf: () => checkOtherHalf(session, dispatch),
    refreshLighting() {
      Promise.all([
        session.lighting.state(),
        session.lighting.outputMode().catch(() => getState().reports.lighting.outputMode),
        session.lighting.readOverlay().catch(() => Object.values(getState().reports.lighting.overlay)),
        features.scenesSupported
          ? session.lighting.scenes.readScenes().catch(() => getState().base.scenes)
          : Promise.resolve(undefined),
        features.extensionSupported
          ? session.lighting.extension().catch(() => getState().reports.lighting.extension)
          : Promise.resolve(undefined),
        features.extensionSupported
          ? session.lighting.extensionLayers().catch(() => getState().reports.lighting.extensionLayers)
          : Promise.resolve(undefined),
        features.conditionalScenesSupported
          ? session.lighting.conditionalScenes
              .read()
              .catch(() => getState().base.runtimeConditionalScenes)
          : Promise.resolve(undefined),
      ]).then(
        ([
          lightingState,
          outputMode,
          overlay,
          scenes,
          extension,
          extensionLayers,
          runtimeConditional,
        ]) =>
          dispatch({
            type: "reported",
            part: { kind: "lighting", state: lightingState, outputMode, overlay, scenes, extension, extensionLayers, runtimeConditional },
          }),
        () => {},
      );
    },
    setLightingState(mutable) {
      const values = [{ item: { kind: "lightingState" as const }, value: mutable }];
      if (realtime.enabled()) return Promise.resolve(realtime.commit(values));
      return Promise.resolve(draft(values) ?? commitValues(context, values));
    },
    setScenePolicy(policy) {
      const values = [{ item: { kind: "layerPolicy" as const }, value: policy }];
      return Promise.resolve(draft(values) ?? commitValues(context, values));
    },
    setWakeLayers(layers) {
      const drafted = draft([{ item: { kind: "wakeLayers" }, value: layers }]);
      if (drafted) return Promise.resolve(drafted);
      return commitValues(context, [{ item: { kind: "wakeLayers" }, value: layers }]);
    },
    setExtensionState(extension, params = [], overlay) {
      const values = [
        { item: { kind: "extension" as const }, value: extension },
        ...(getState().reports.lighting.extensionLayers ? [{ item: { kind: "extensionOverlay" as const }, value: overlay ?? null }] : []),
        ...params.map(({ effect, index, value }) => ({ item: { kind: "effectParam" as const, effect, index }, value })),
      ];
      if (realtime.enabled()) return Promise.resolve(realtime.commit(values));
      const drafted = draft(values);
      if (drafted) return Promise.resolve(drafted);
      // Live: one commit through Send's path, which writes only the parts that changed (todo 2).
      return commitValues(context, values).then((done) => {
        if (!done.ok) return done;
        const now = getState();
        const effect = extensionOf(now)?.state.effect;
        if (effect !== undefined) for (const each of paramEffects(effect, extensionLayersOf(now)?.overlay)) loadParams(each);
        return done;
      });
    },
    loadExtensionParams: loadParams,
  };
}
