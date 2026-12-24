// The side inspector on the keymap screen: an encoder, with the keyboard's
// pointing devices listed under it (ui/pointing/DeviceList.tsx). Keys are
// edited below the keyboard (KeyEditor.tsx); a touchpad in its own window.

import { useEffect, useState } from "react";
import type { EncoderAction, KeyAction } from "../../model/action-types";
import { useUnwritten } from "../shared/saved-file";
import { useTerms } from "../shared/terms";
import { useWorkbench } from "../shared/state";
import { ActionEditor } from "./ActionEditor";
import { DeviceList } from "../pointing/DeviceList";
import { SectionLabel } from "../shared/kit";
import { cx } from "../shared/cx";
import { CloseIcon } from "../shared/icons";
import { useKeyText } from "../shared/useKeyText";

function EncoderInspector({ id }: { id: number }) {
  const keyText = useKeyText();
  const { bundle, state, io } = useWorkbench();
  const term = useTerms();
  const layer = state.view.uiLayer;
  const encoder = state.want.encoders[layer]?.[id];
  const staged = useUnwritten()({ kind: "encoder", layer, id });
  const [slot, setSlot] = useState<"cw" | "ccw">("cw");

  useEffect(() => {
    io.loadEncoder(layer, id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layer, id]);

  const current: EncoderAction = encoder ?? {
    clockwise: "No",
    counter_clockwise: "No",
  };
  const slotAction =
    slot === "cw" ? current.clockwise : current.counter_clockwise;

  const commit = (action: KeyAction) => {
    const next: EncoderAction =
      slot === "cw"
        ? { ...current, clockwise: action }
        : { ...current, counter_clockwise: action };
    io.setEncoder(layer, id, next);
  };

  const slotChip = (
    which: "cw" | "ccw",
    label: string,
    title: string,
    value: KeyAction,
  ) => (
    <button
      type="button"
      onClick={() => setSlot(which)}
      title={title}
      className={cx(
        "flex flex-1 cursor-pointer flex-col items-start gap-0.5 rounded-lg border px-3 py-2 transition-colors duration-120",
        slot === which
          ? "border-accent bg-accent-dim/30"
          : "border-line bg-raised hover:border-line-strong",
      )}
    >
      <span className="text-caption font-semibold uppercase tracking-wider text-faint">
        {label}
      </span>
      <span className="font-mono text-ui text-ink">
        {keyText.glyph(value).text || "unset"}
      </span>
    </button>
  );

  return (
    <div className="flex flex-col gap-4">
      <div>
        <div className="flex items-center justify-between">
          <SectionLabel>Encoder {id}</SectionLabel>
          <span className="font-mono text-small text-faint">
            layer {layer}
          </span>
        </div>
        {staged && (
          <div className="mt-1 text-small text-accent">
            {term(bundle.session.kind === "offline" ? "keys.changedNote" : "keys.stagedNote")}
          </div>
        )}
        <div className="mt-2 flex gap-2">
          {slotChip("cw", "CW ↻", "Clockwise", current.clockwise)}
          {slotChip(
            "ccw",
            "CCW ↺",
            "Counter-clockwise",
            current.counter_clockwise,
          )}
        </div>
      </div>
      <div className="flex h-[360px] shrink-0 flex-col">
        <ActionEditor
          key={`${layer}:${id}:${slot}`}
          current={slotAction}
          numLayers={bundle.caps.num_layers}
          onCommit={commit}
        />
      </div>
    </div>
  );
}

export function KeymapInspector() {
  const { state, dispatch } = useWorkbench();
  // Only an encoder opens this panel; keys and combos are edited below the
  // keyboard (KeyEditor, ComboEditor), a touchpad in its window.
  const selection = state.view.selection;
  if (selection?.type !== "encoder") return null;

  return (
    <div className="flex flex-col">
      <div className="mb-2 flex justify-end">
        <button
          type="button"
          className="flex cursor-pointer items-center gap-1 text-small text-faint transition-colors duration-120 hover:text-mute"
          onClick={() => dispatch({ type: "select", selection: null })}
        >
          <CloseIcon size={11} />
          Clear selection
        </button>
      </div>
      <EncoderInspector id={selection.id} />
      <DeviceList />
    </div>
  );
}
