// The io's lighting: refresh, the lighting state, scenes, the rule table, wake
// layers and the extension effect with its parameters. In Draft the controls
// change what you want through the io's `draft`, judged by Guard and refused
// while Send runs (ADR 0018); in Live they are written at once, the lights and
// effects by the writer in realtime.ts (ADR 0103), judged the same way (ADR 0126).

import { commitValues } from "./apply";
import type { IoContext, IoWriteResult, WorkbenchIo } from "./io";
import type { SyncItem } from "../sync";
import { judgedEdit } from "./guard-io";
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

  // Live's lights and effects: the same judged edit as Draft's, then the writer.
  const live = (values: Array<{ item: SyncItem; value: unknown }>): Promise<IoWriteResult> =>
    realtime.follow(judgedEdit(context, [{ type: "wantSet", values }]));

  return {
    checkOtherHalf: () => checkOtherHalf(session, dispatch),
    refreshLighting() {
      Promise.all([
        session.lighting.state(),
        session.lighting.outputMode().catch(() => getState().reports.lighting.outputMode),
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
          scenes,
          extension,
          extensionLayers,
          runtimeConditional,
        ]) =>
          dispatch({
            type: "reported",
            part: { kind: "lighting", state: lightingState, outputMode, scenes, extension, extensionLayers, runtimeConditional },
          }),
        () => {},
      );
    },
    setLightingState(mutable) {
      const values = [{ item: { kind: "lightingState" as const }, value: mutable }];
      return draft(values) ?? live(values);
    },
    setScenePolicy(policy) {
      const values = [{ item: { kind: "layerPolicy" as const }, value: policy }];
      return draft(values) ?? commitValues(context, values);
    },
    setWakeLayers(layers) {
      const values = [{ item: { kind: "wakeLayers" as const }, value: layers }];
      return draft(values) ?? commitValues(context, values);
    },
    setExtensionState(extension, params = [], overlay) {
      const values = [
        { item: { kind: "extension" as const }, value: extension },
        ...(getState().reports.lighting.extensionLayers ? [{ item: { kind: "extensionOverlay" as const }, value: overlay ?? null }] : []),
        ...params.map(({ effect, index, value }) => ({ item: { kind: "effectParam" as const, effect, index }, value })),
      ];
      return draft(values) ?? live(values);
    },
    loadExtensionParams: loadParams,
  };
}
